"""swf_inventory.py - read-only structural inventory of the SWF files inside a zip.

Usage:
    python -I -u swf_inventory.py <archive.zip> <out_dir> [detail_prefix] [totals_exclude]

Each .swf member is read into memory (nothing is extracted to disk), its tag list is
walked, and two files are written:
    <out_dir>/inventory.json   everything, machine readable
    <out_dir>/summary.txt      the human summary

Nothing from the SWF is executed: the files are treated as data only.
detail_prefix (default "games/") selects the members that get a detailed section.
totals_exclude: members whose path contains this text stay out of the totals.

The numbers this prints are the reference that every later export is reconciled
against (so many sprites, sounds, bitmaps, classes), which is why it does not depend
on the decompiler.
"""
import datetime
import hashlib
import json
import lzma
import os
import re
import struct
import sys
import textwrap
import zipfile
import zlib
from collections import Counter

MAX_BODY = 256 * 1024 * 1024
MAX_MEMBER = 200 * 1024 * 1024

TAG = {
    0: 'End', 1: 'ShowFrame', 2: 'DefineShape', 4: 'PlaceObject', 5: 'RemoveObject', 6: 'DefineBits',
    7: 'DefineButton', 8: 'JPEGTables', 9: 'SetBackgroundColor', 10: 'DefineFont', 11: 'DefineText',
    12: 'DoAction', 13: 'DefineFontInfo', 14: 'DefineSound', 15: 'StartSound', 17: 'DefineButtonSound',
    18: 'SoundStreamHead', 19: 'SoundStreamBlock', 20: 'DefineBitsLossless', 21: 'DefineBitsJPEG2',
    22: 'DefineShape2', 23: 'DefineButtonCxform', 24: 'Protect', 26: 'PlaceObject2', 28: 'RemoveObject2',
    32: 'DefineShape3', 33: 'DefineText2', 34: 'DefineButton2', 35: 'DefineBitsJPEG3',
    36: 'DefineBitsLossless2', 37: 'DefineEditText', 39: 'DefineSprite', 41: 'ProductInfo', 43: 'FrameLabel',
    45: 'SoundStreamHead2', 46: 'DefineMorphShape', 48: 'DefineFont2', 56: 'ExportAssets',
    57: 'ImportAssets', 58: 'EnableDebugger', 59: 'DoInitAction', 60: 'DefineVideoStream', 61: 'VideoFrame',
    62: 'DefineFontInfo2', 63: 'DebugID', 64: 'EnableDebugger2', 65: 'ScriptLimits', 66: 'SetTabIndex',
    69: 'FileAttributes', 70: 'PlaceObject3', 71: 'ImportAssets2', 72: 'DoABC1', 73: 'DefineFontAlignZones',
    74: 'CSMTextSettings', 75: 'DefineFont3', 76: 'SymbolClass', 77: 'Metadata', 78: 'DefineScalingGrid',
    82: 'DoABC', 83: 'DefineShape4', 84: 'DefineMorphShape2', 86: 'DefineSceneAndFrameLabelData',
    87: 'DefineBinaryData', 88: 'DefineFontName', 89: 'StartSound2', 90: 'DefineBitsJPEG4', 91: 'DefineFont4',
}

OPS = {
    0x04: 'NextFrame', 0x05: 'PrevFrame', 0x06: 'Play', 0x07: 'Stop', 0x08: 'ToggleQuality', 0x09: 'StopSounds',
    0x0A: 'Add', 0x0B: 'Subtract', 0x0C: 'Multiply', 0x0D: 'Divide', 0x0E: 'Equals', 0x0F: 'Less', 0x10: 'And',
    0x11: 'Or', 0x12: 'Not', 0x13: 'StringEquals', 0x14: 'StringLength', 0x15: 'StringExtract', 0x17: 'Pop',
    0x18: 'ToInteger', 0x1C: 'GetVariable', 0x1D: 'SetVariable', 0x20: 'SetTarget2', 0x21: 'StringAdd',
    0x22: 'GetProperty', 0x23: 'SetProperty', 0x24: 'CloneSprite', 0x25: 'RemoveSprite', 0x26: 'Trace',
    0x27: 'StartDrag', 0x28: 'EndDrag', 0x29: 'StringLess', 0x2A: 'Throw', 0x2B: 'CastOp', 0x2C: 'ImplementsOp',
    0x2D: 'FSCommand2', 0x30: 'RandomNumber', 0x31: 'MBStringLength', 0x32: 'CharToAscii', 0x33: 'AsciiToChar',
    0x34: 'GetTime', 0x35: 'MBStringExtract', 0x36: 'MBCharToAscii', 0x37: 'MBAsciiToChar', 0x3A: 'Delete',
    0x3B: 'Delete2', 0x3C: 'DefineLocal', 0x3D: 'CallFunction', 0x3E: 'Return', 0x3F: 'Modulo', 0x40: 'NewObject',
    0x41: 'DefineLocal2', 0x42: 'InitArray', 0x43: 'InitObject', 0x44: 'TypeOf', 0x45: 'TargetPath',
    0x46: 'Enumerate', 0x47: 'Add2', 0x48: 'Less2', 0x49: 'Equals2', 0x4A: 'ToNumber', 0x4B: 'ToString',
    0x4C: 'PushDuplicate', 0x4D: 'StackSwap', 0x4E: 'GetMember', 0x4F: 'SetMember', 0x50: 'Increment',
    0x51: 'Decrement', 0x52: 'CallMethod', 0x53: 'NewMethod', 0x54: 'InstanceOf', 0x55: 'Enumerate2',
    0x60: 'BitAnd', 0x61: 'BitOr', 0x62: 'BitXor', 0x63: 'BitLShift', 0x64: 'BitRShift', 0x65: 'BitURShift',
    0x66: 'StrictEquals', 0x67: 'Greater', 0x68: 'StringGreater', 0x69: 'Extends',
    0x81: 'GotoFrame', 0x83: 'GetURL', 0x87: 'StoreRegister', 0x88: 'ConstantPool', 0x8A: 'WaitForFrame',
    0x8B: 'SetTarget', 0x8C: 'GoToLabel', 0x8D: 'WaitForFrame2', 0x8E: 'DefineFunction2', 0x8F: 'Try',
    0x94: 'With', 0x96: 'Push', 0x99: 'Jump', 0x9A: 'GetURL2', 0x9B: 'DefineFunction', 0x9D: 'If', 0x9E: 'Call',
    0x9F: 'GotoFrame2',
}

# Opcodes whose presence changes how the port has to be written (see PLAN.md, "semantic traps").
TRAP_OPS = [
    'RandomNumber', 'GetTime', 'Enumerate', 'Enumerate2', 'CloneSprite', 'RemoveSprite', 'SetTarget', 'SetTarget2',
    'GetProperty', 'SetProperty', 'Call', 'With', 'Try', 'Throw', 'Extends', 'ImplementsOp', 'GetURL', 'GetURL2',
    'StartDrag', 'ToggleQuality', 'StopSounds', 'ToInteger', 'Add', 'Equals', 'Less', 'And', 'Or', 'StringAdd',
    'StringEquals', 'StringLength', 'StringExtract', 'StringLess', 'MBStringLength', 'MBStringExtract',
    'CharToAscii', 'AsciiToChar', 'Delete', 'Delete2', 'TargetPath', 'TypeOf', 'InstanceOf', 'CastOp',
    'Stop', 'Play', 'GotoFrame', 'GotoFrame2', 'GoToLabel', 'NextFrame', 'PrevFrame', 'WaitForFrame',
    'WaitForFrame2', 'FSCommand2', 'Trace',
]

API_GROUPS = [
    ('display list', ['attachMovie', 'duplicateMovieClip', 'createEmptyMovieClip', 'removeMovieClip', 'swapDepths',
                      'getNextHighestDepth', 'getDepth', 'getInstanceAtDepth', 'setMask', 'createTextField',
                      'attachBitmap', 'unloadMovie']),
    ('timeline', ['gotoAndPlay', 'gotoAndStop', 'nextFrame', 'prevFrame', 'play', 'stop', '_currentframe',
                  '_totalframes', '_framesloaded', 'onEnterFrame']),
    ('collision / geometry', ['hitTest', 'getBounds', 'getRect', 'localToGlobal', 'globalToLocal', '_xmouse',
                              '_ymouse', '_droptarget', 'startDrag', '_width', '_height', '_rotation', '_xscale',
                              '_yscale', '_alpha', '_visible']),
    ('drawing API', ['beginFill', 'beginGradientFill', 'lineStyle', 'moveTo', 'lineTo', 'curveTo', 'endFill',
                     'clear']),
    ('bitmap / filters (Flash 8)', ['BitmapData', 'filters', 'GlowFilter', 'BlurFilter', 'DropShadowFilter',
                                    'BevelFilter', 'ColorMatrixFilter', 'DisplacementMapFilter',
                                    'ConvolutionFilter', 'blendMode', 'cacheAsBitmap', 'ColorTransform', 'Matrix',
                                    'Point', 'Rectangle', 'Transform', 'scrollRect', 'opaqueBackground',
                                    'scale9Grid']),
    ('colour', ['Color', 'setRGB', 'getRGB', 'setTransform', 'getTransform']),
    ('timers', ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'getTimer', 'Date',
                'updateAfterEvent']),
    ('input', ['Key', 'isDown', 'isToggled', 'getCode', 'getAscii', 'onKeyDown', 'onKeyUp', 'Mouse', 'onMouseDown',
               'onMouseUp', 'onMouseMove', 'onMouseWheel', 'onPress', 'onRelease', 'onReleaseOutside', 'onRollOver',
               'onRollOut', 'onDragOver', 'onDragOut', 'useHandCursor', 'addListener', 'removeListener',
               'Selection', 'setFocus']),
    ('sound', ['Sound', 'attachSound', 'setVolume', 'getVolume', 'setPan', 'loadSound', 'onSoundComplete',
               'stopAllSounds']),
    ('loading', ['loadMovie', 'loadMovieNum', 'MovieClipLoader', 'loadClip', 'onLoadInit', 'onLoadComplete',
                 'onLoadProgress', 'onLoadError', 'getBytesLoaded', 'getBytesTotal', '_lockroot', '_url',
                 '_level0']),
    ('network / storage', ['LoadVars', 'sendAndLoad', 'XML', 'XMLSocket', 'onData', 'getURL', 'loadVariables',
                           'SharedObject', 'getLocal', 'flush', 'LocalConnection', 'ExternalInterface', 'fscommand',
                           'System', 'allowDomain', 'security', 'capabilities']),
    ('text', ['TextField', 'TextFormat', 'htmlText', 'setTextFormat', 'setNewTextFormat', 'embedFonts', 'autoSize',
              'textWidth', 'StyleSheet']),
    ('stage', ['Stage', 'scaleMode', 'showMenu', '_quality', '_highquality', 'ContextMenu', '_focusrect',
               'onResize']),
    ('dynamic / reflection', ['eval', '_root', '_global', '_parent', '__proto__', 'prototype', 'registerClass',
                              'ASSetPropFlags', '__resolve', 'addProperty', 'watch', 'unwatch', 'apply',
                              'arguments', 'callee']),
    ('components / tweens', ['mx', 'Tween', 'Delegate', 'easing', 'transitions', 'EventDispatcher',
                             'dispatchEvent', 'addEventListener']),
    ('arrays / strings', ['sortOn', 'sort', 'splice', 'NUMERIC', 'DESCENDING', 'split', 'substr', 'substring',
                          'charCodeAt', 'fromCharCode']),
    ('math', ['random', 'atan2', 'sqrt', 'floor', 'ceil', 'round', 'sin', 'cos', 'abs', 'min', 'max', 'pow']),
]

AS3_API_GROUPS = [
    ('display classes', ['Sprite', 'MovieClip', 'Bitmap', 'BitmapData', 'Shape', 'Graphics', 'Loader', 'LoaderInfo',
                         'Stage', 'SimpleButton', 'DisplayObjectContainer', 'BlendMode', 'StageQuality',
                         'StageScaleMode', 'StageAlign', 'StageDisplayState', 'PixelSnapping']),
    ('display list', ['addChild', 'addChildAt', 'removeChild', 'removeChildAt', 'setChildIndex', 'getChildIndex',
                      'swapChildren', 'swapChildrenAt', 'getChildByName', 'getChildAt', 'numChildren', 'contains',
                      'mask', 'cacheAsBitmap', 'scrollRect', 'blendMode', 'filters', 'transform', 'colorTransform',
                      'opaqueBackground', 'scale9Grid', 'mouseEnabled', 'mouseChildren', 'buttonMode', 'visible',
                      'alpha', 'rotation', 'scaleX', 'scaleY']),
    ('timeline', ['gotoAndStop', 'gotoAndPlay', 'nextFrame', 'prevFrame', 'play', 'stop', 'currentFrame',
                  'totalFrames', 'currentLabel', 'currentLabels', 'addFrameScript', 'framesLoaded', 'frameRate']),
    ('collision / geometry', ['hitTestObject', 'hitTestPoint', 'hitTest', 'getBounds', 'getRect', 'localToGlobal',
                              'globalToLocal', 'mouseX', 'mouseY', 'Point', 'Rectangle', 'Matrix', 'ColorTransform',
                              'intersects', 'intersection', 'containsPoint', 'containsRect', 'distance',
                              'interpolate', 'polar', 'transformPoint', 'deltaTransformPoint', 'concat', 'invert']),
    ('bitmap operations', ['draw', 'copyPixels', 'copyChannel', 'getPixel', 'getPixel32', 'setPixel', 'setPixel32',
                           'fillRect', 'applyFilter', 'lock', 'unlock', 'scroll', 'threshold', 'perlinNoise',
                           'noise', 'floodFill', 'dispose', 'getColorBoundsRect', 'paletteMap', 'merge',
                           'pixelDissolve', 'getPixels', 'setPixels', 'smoothing', 'bitmapData']),
    ('drawing API', ['beginFill', 'beginBitmapFill', 'beginGradientFill', 'lineStyle', 'lineGradientStyle', 'moveTo',
                     'lineTo', 'curveTo', 'drawRect', 'drawCircle', 'drawEllipse', 'drawRoundRect', 'endFill',
                     'clear', 'graphics']),
    ('filters', ['GlowFilter', 'BlurFilter', 'DropShadowFilter', 'BevelFilter', 'ColorMatrixFilter',
                 'ConvolutionFilter', 'DisplacementMapFilter', 'GradientGlowFilter', 'BitmapFilterQuality']),
    ('events', ['addEventListener', 'removeEventListener', 'dispatchEvent', 'hasEventListener', 'Event',
                'MouseEvent', 'KeyboardEvent', 'TimerEvent', 'ProgressEvent', 'IOErrorEvent', 'SecurityErrorEvent',
                'FocusEvent', 'EventDispatcher', 'enterFrame', 'ENTER_FRAME', 'exitFrame', 'render',
                'addedToStage', 'ADDED_TO_STAGE', 'removedFromStage', 'activate', 'deactivate', 'ACTIVATE',
                'DEACTIVATE', 'updateAfterEvent', 'stopPropagation', 'stopImmediatePropagation']),
    ('timers', ['Timer', 'getTimer', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'Date']),
    ('input', ['Keyboard', 'keyCode', 'charCode', 'KEY_DOWN', 'KEY_UP', 'MOUSE_DOWN', 'MOUSE_UP', 'MOUSE_MOVE',
               'CLICK', 'ROLL_OVER', 'ROLL_OUT', 'MOUSE_OVER', 'MOUSE_OUT', 'MOUSE_WHEEL', 'MOUSE_LEAVE',
               'DOUBLE_CLICK', 'Mouse', 'focus', 'stageFocusRect', 'ContextMenu', 'ContextMenuItem']),
    ('sound', ['Sound', 'SoundChannel', 'SoundTransform', 'SoundMixer', 'soundTransform', 'SOUND_COMPLETE',
               'stopAll', 'volume', 'pan', 'position', 'SoundLoaderContext', 'computeSpectrum', 'leftPeak']),
    ('loading', ['Loader', 'URLLoader', 'URLRequest', 'URLVariables', 'LoaderContext', 'ApplicationDomain',
                 'getDefinition', 'hasDefinition', 'getDefinitionByName', 'loadBytes', 'contentLoaderInfo',
                 'bytesLoaded', 'bytesTotal', 'loaderInfo', 'parameters', 'sharedEvents', 'URLLoaderDataFormat']),
    ('network / storage', ['SharedObject', 'getLocal', 'flush', 'LocalConnection', 'ExternalInterface',
                           'navigateToURL', 'sendToURL', 'Socket', 'XMLSocket', 'Security', 'allowDomain',
                           'allowInsecureDomain', 'loadPolicyFile', 'sandboxType', 'Capabilities', 'System',
                           'fscommand', 'FileReference', 'NetConnection', 'NetStream']),
    ('text', ['TextField', 'TextFormat', 'TextFieldAutoSize', 'TextFieldType', 'htmlText', 'embedFonts',
              'defaultTextFormat', 'setTextFormat', 'autoSize', 'textWidth', 'textHeight', 'Font', 'registerFont',
              'StyleSheet', 'AntiAliasType', 'selectable']),
    ('language features that need care', ['Dictionary', 'ByteArray', 'Vector', 'XML', 'XMLList', 'Proxy',
                                          'flash_proxy', 'describeType', 'getQualifiedClassName',
                                          'getQualifiedSuperclassName', 'Namespace', 'QName', 'RegExp', 'int',
                                          'uint', 'apply', 'call', 'arguments', 'callee', 'prototype',
                                          'hasOwnProperty', 'sortOn', 'sort', 'NUMERIC', 'DESCENDING', 'toFixed',
                                          'toPrecision']),
    ('math', ['random', 'atan2', 'sqrt', 'floor', 'ceil', 'round', 'sin', 'cos', 'abs', 'min', 'max', 'pow']),
]

DEFINE_KIND = {39: 'sprite', 14: 'sound', 6: 'bitmap', 21: 'bitmap', 35: 'bitmap', 90: 'bitmap', 20: 'bitmap',
               36: 'bitmap', 10: 'font', 48: 'font', 75: 'font', 91: 'font', 37: 'text field', 11: 'text',
               33: 'text', 7: 'button', 34: 'button', 2: 'shape', 22: 'shape', 32: 'shape', 83: 'shape',
               46: 'shape', 84: 'shape', 87: 'binary', 60: 'video'}
IDENT = re.compile(r'^[A-Za-z_$][A-Za-z0-9_$]*$')

SND_FMT = {0: 'raw', 1: 'ADPCM', 2: 'MP3', 3: 'raw-LE', 4: 'Nellymoser16k', 5: 'Nellymoser8k', 6: 'Nellymoser',
           11: 'Speex'}
RATES = [5512, 11025, 22050, 44100]
FILTERS = {0: 'DropShadow', 1: 'Blur', 2: 'Glow', 3: 'Bevel', 4: 'GradientGlow', 5: 'Convolution',
           6: 'ColorMatrix', 7: 'GradientBevel'}
BLEND = {0: 'normal', 1: 'normal', 2: 'layer', 3: 'multiply', 4: 'screen', 5: 'lighten', 6: 'darken',
         7: 'difference', 8: 'add', 9: 'subtract', 10: 'invert', 11: 'alpha', 12: 'erase', 13: 'overlay',
         14: 'hardlight'}
CLIP_EVENTS = [(0x01, 'load'), (0x02, 'enterFrame'), (0x04, 'unload'), (0x08, 'mouseMove'), (0x10, 'mouseDown'),
               (0x20, 'mouseUp'), (0x40, 'keyDown'), (0x80, 'keyUp'), (0x0100, 'data'), (0x0200, 'initialize'),
               (0x0400, 'press'), (0x0800, 'release'), (0x1000, 'releaseOutside'), (0x2000, 'rollOver'),
               (0x4000, 'rollOut'), (0x8000, 'dragOver'), (0x010000, 'dragOut'), (0x020000, 'keyPress'),
               (0x040000, 'construct')]
FILE_REF = re.compile(r'(?i)(https?://|\.swf|\.xml|\.php|\.asp|\.txt|\.mp3|\.jpg|\.jpeg|\.png|\.gif|\.flv|\.css'
                      r'|\.json|\.html?)')


def u16(d, p):
    return d[p] | (d[p + 1] << 8)


def u32(d, p):
    return struct.unpack_from('<I', d, p)[0]


def cstr(d, p, end):
    e = d.index(0, p, end)  # ValueError when the terminator is missing
    return d[p:e].decode('utf-8', 'replace'), e + 1


class Bits:
    def __init__(self, d, p):
        self.d = d
        self.pos = p
        self.bit = 0

    def ub(self, n):
        v = 0
        for _ in range(n):
            v = (v << 1) | ((self.d[self.pos] >> (7 - self.bit)) & 1)
            self.bit += 1
            if self.bit == 8:
                self.bit = 0
                self.pos += 1
        return v

    def sb(self, n):
        v = self.ub(n)
        if n and v & (1 << (n - 1)):
            v -= 1 << n
        return v

    def align(self):
        if self.bit:
            self.bit = 0
            self.pos += 1


def read_rect(d, p):
    b = Bits(d, p)
    n = b.ub(5)
    vals = [b.sb(n) for _ in range(4)]  # xmin, xmax, ymin, ymax (twips)
    b.align()
    return vals, b.pos


def skip_matrix(d, p):
    b = Bits(d, p)
    hs = b.ub(1)
    if hs:
        n = b.ub(5)
        b.ub(n)
        b.ub(n)
    hr = b.ub(1)
    if hr:
        n = b.ub(5)
        b.ub(n)
        b.ub(n)
    n = b.ub(5)
    b.ub(n)
    b.ub(n)
    b.align()
    return b.pos, hs, hr


def skip_cxform_alpha(d, p):
    b = Bits(d, p)
    has_add = b.ub(1)
    has_mult = b.ub(1)
    n = b.ub(4)
    if has_mult:
        for _ in range(4):
            b.ub(n)
    if has_add:
        for _ in range(4):
            b.ub(n)
    b.align()
    return b.pos, has_add, has_mult


def read_filters(d, p):
    n = d[p]
    p += 1
    ids = []
    for _ in range(n):
        fid = d[p]
        p += 1
        ids.append(fid)
        if fid == 0:
            p += 23
        elif fid == 1:
            p += 9
        elif fid == 2:
            p += 15
        elif fid == 3:
            p += 27
        elif fid in (4, 7):
            p += 1 + d[p] * 5 + 19
        elif fid == 5:
            p += 2 + 8 + d[p] * d[p + 1] * 4 + 5
        elif fid == 6:
            p += 80
        else:
            raise ValueError('unknown filter id %d' % fid)
    return ids, p


def iter_tags(d, p, end):
    while p + 2 <= end:
        v = u16(d, p)
        p += 2
        code = v >> 6
        ln = v & 0x3F
        if ln == 0x3F:
            if p + 4 > end:
                return
            ln = u32(d, p)
            p += 4
        yield code, p, ln
        p += ln
        if code == 0:
            return


def new_acc():
    return {'ops': Counter(), 'strings': set(), 'func_names': set(), 'functions': 0, 'bytes': 0, 'unknown_ops': 0,
            'parse_errors': 0, 'no_end': 0, 'trailing': 0}


def scan_actions(d, p, end, acc):
    """Linear walk over one AVM1 action list. Collects opcodes and strings; executes nothing."""
    start = p
    ended = False
    while p < end:
        op = d[p]
        p += 1
        if op == 0:
            ended = True
            break
        acc['ops'][op] += 1
        if op not in OPS:
            acc['unknown_ops'] += 1
        if op >= 0x80:
            if p + 2 > end:
                acc['parse_errors'] += 1
                break
            ln = u16(d, p)
            p += 2
            q = p
            qe = min(p + ln, end)
            try:
                if op == 0x88:
                    n = u16(d, q)
                    q += 2
                    for _ in range(n):
                        s, q = cstr(d, q, qe)
                        acc['strings'].add(s)
                elif op == 0x96:
                    while q < qe:
                        t = d[q]
                        q += 1
                        if t == 0:
                            s, q = cstr(d, q, qe)
                            acc['strings'].add(s)
                        elif t in (1, 7):
                            q += 4
                        elif t in (2, 3):
                            pass
                        elif t in (4, 5, 8):
                            q += 1
                        elif t == 6:
                            q += 8
                        elif t == 9:
                            q += 2
                        else:
                            acc['parse_errors'] += 1
                            break
                elif op in (0x9B, 0x8E):
                    s, q = cstr(d, q, qe)
                    acc['functions'] += 1
                    if s:
                        acc['func_names'].add(s)
                elif op == 0x83:
                    s, q = cstr(d, q, qe)
                    acc['strings'].add(s)
                    s, q = cstr(d, q, qe)
                    acc['strings'].add(s)
                elif op in (0x8B, 0x8C):
                    s, q = cstr(d, q, qe)
                    acc['strings'].add(s)
            except (ValueError, IndexError):
                acc['parse_errors'] += 1
            p += ln
    if not ended:
        acc['no_end'] += 1
    elif p < end:
        acc['trailing'] += end - p
    acc['bytes'] += min(p, end) - start


class ABC:
    """Cursor over AVM2 (ActionScript 3) bytecode data."""

    def __init__(self, d, p):
        self.d = d
        self.p = p

    def u8(self):
        v = self.d[self.p]
        self.p += 1
        return v

    def u30(self):
        r = 0
        s = 0
        while True:
            b = self.d[self.p]
            self.p += 1
            r |= (b & 0x7F) << s
            s += 7
            if not b & 0x80 or s >= 35:
                break
        return r & 0xFFFFFFFF


def parse_abc(d, p, end):
    """Read one ABC block: constant pool, class table and method-body sizes. Disassembles and runs nothing."""
    r = ABC(d, p + 4)
    version = '%d.%d' % (u16(d, p + 2), u16(d, p))
    for _ in range(max(r.u30() - 1, 0)):   # ints
        r.u30()
    for _ in range(max(r.u30() - 1, 0)):   # uints
        r.u30()
    n = r.u30()                            # doubles
    r.p += 8 * max(n - 1, 0)
    strings = ['']
    for _ in range(max(r.u30() - 1, 0)):
        ln = r.u30()
        strings.append(d[r.p:r.p + ln].decode('utf-8', 'replace'))
        r.p += ln
    ns = [(0, 0)]
    for _ in range(max(r.u30() - 1, 0)):
        k = r.u8()
        ns.append((k, r.u30()))
    for _ in range(max(r.u30() - 1, 0)):   # namespace sets
        for _ in range(r.u30()):
            r.u30()
    mn = [None]
    for _ in range(max(r.u30() - 1, 0)):
        k = r.u8()
        if k in (0x07, 0x0D):
            a = r.u30()
            mn.append(('Q', a, r.u30()))
        elif k in (0x0F, 0x10):
            mn.append(('N', r.u30()))
        elif k in (0x11, 0x12):
            mn.append(('L',))
        elif k in (0x09, 0x0E):
            a = r.u30()
            r.u30()
            mn.append(('N', a))
        elif k in (0x1B, 0x1C):
            r.u30()
            mn.append(('L',))
        elif k == 0x1D:
            a = r.u30()
            mn.append(('T', a, [r.u30() for _ in range(r.u30())]))
        else:
            raise ValueError('unknown multiname kind 0x%02x' % k)

    def st(i):
        return strings[i] if 0 <= i < len(strings) else '?'

    def qn(i, depth=0):
        if not 0 < i < len(mn):
            return '', '*'
        m = mn[i]
        if m[0] == 'Q':
            return (st(ns[m[1]][1]) if 0 <= m[1] < len(ns) else ''), st(m[2])
        if m[0] == 'N':
            return '', st(m[1])
        if m[0] == 'T' and depth < 4:
            base = qn(m[1], depth + 1)
            return base[0], '%s.<%s>' % (base[1], ','.join(full(x, depth + 1) for x in m[2]))
        return '', '*'

    def full(i, depth=0):
        a, b = qn(i, depth)
        return a + '.' + b if a else b

    method_count = r.u30()
    for _ in range(method_count):
        pc = r.u30()
        r.u30()
        for _ in range(pc):
            r.u30()
        r.u30()
        flags = r.u8()
        if flags & 0x08:
            for _ in range(r.u30()):
                r.u30()
                r.u8()
        if flags & 0x80:
            for _ in range(pc):
                r.u30()
    meta = Counter()
    for _ in range(r.u30()):
        nm = r.u30()
        items = r.u30()
        for _ in range(items * 2):
            r.u30()
        meta[st(nm)] += 1

    def traits():
        out = []
        for _ in range(r.u30()):
            name = r.u30()
            kind = r.u8()
            k = kind & 0x0F
            t = {'name': name, 'kind': k}
            if k in (0, 6):
                r.u30()
                r.u30()
                if r.u30():
                    r.u8()
            elif k == 4:
                r.u30()
                r.u30()
            elif k in (1, 2, 3, 5):
                r.u30()
                t['method'] = r.u30()
            else:
                raise ValueError('unknown trait kind %d' % k)
            if (kind >> 4) & 0x04:
                for _ in range(r.u30()):
                    r.u30()
            out.append(t)
        return out

    instances = []
    class_count = r.u30()
    for _ in range(class_count):
        name = r.u30()
        sup = r.u30()
        flags = r.u8()
        if flags & 0x08:
            r.u30()
        ifc = [r.u30() for _ in range(r.u30())]
        iinit = r.u30()
        instances.append({'name': name, 'super': sup, 'flags': flags, 'interfaces': ifc, 'iinit': iinit,
                          'traits': traits()})
    statics = []
    for _ in range(class_count):
        cinit = r.u30()
        statics.append({'cinit': cinit, 'traits': traits()})
    scripts = []
    for _ in range(r.u30()):
        init = r.u30()
        scripts.append({'init': init, 'traits': traits()})
    bodies = {}
    for _ in range(r.u30()):
        m = r.u30()
        for _ in range(4):
            r.u30()
        cl = r.u30()
        r.p += cl
        for _ in range(r.u30()):
            for _ in range(5):
                r.u30()
        traits()
        bodies[m] = cl

    classes = []
    attributed = 0
    idents = 0
    plain = 0
    for inst, cls in zip(instances, statics):
        pkg, name = qn(inst['name'])
        own = [inst['iinit'], cls['cinit']]
        own += [t['method'] for t in inst['traits'] + cls['traits'] if 'method' in t]
        code = sum(bodies.get(m, 0) for m in own)
        attributed += code
        inames = [qn(t['name'])[1] for t in inst['traits']]
        snames = [qn(t['name'])[1] for t in cls['traits']]
        for x in [name] + inames + snames:
            idents += 1
            plain += 1 if IDENT.match(x) else 0
        classes.append({
            'package': pkg, 'name': name, 'super': full(inst['super']) if inst['super'] else '',
            'interface': bool(inst['flags'] & 0x04), 'implements': [full(x) for x in inst['interfaces']],
            'methods': sum(1 for t in inst['traits'] if t['kind'] == 1),
            'accessors': sum(1 for t in inst['traits'] if t['kind'] in (2, 3)),
            'fields': sum(1 for t in inst['traits'] if t['kind'] in (0, 6)),
            'static_methods': sum(1 for t in cls['traits'] if t['kind'] in (1, 2, 3)),
            'static_fields': sum(1 for t in cls['traits'] if t['kind'] in (0, 6)),
            'frame_scripts': sum(1 for x in inames if re.match(r'^frame\d+$', x)),
            'code_bytes': code, 'members': sorted(set(inames)), 'static_members': sorted(set(snames)),
        })
    script_code = 0
    for s in scripts:
        script_code += bodies.get(s['init'], 0)
        script_code += sum(bodies.get(t['method'], 0) for t in s['traits'] if 'method' in t)
    total = sum(bodies.values())
    defined = {c['package'] for c in classes}
    ext = set()
    for m in mn[1:]:
        if m[0] == 'Q' and 0 <= m[1] < len(ns) and ns[m[1]][0] == 0x16:
            pkg = st(ns[m[1]][1])
            if pkg and pkg not in defined:
                ext.add(pkg + '.' + st(m[2]))
    return {'version': version, 'strings': set(strings), 'classes': classes, 'methods': method_count,
            'bodies': len(bodies), 'code_bytes': total, 'script_bytes': script_code,
            'closure_bytes': max(total - attributed - script_code, 0), 'metadata': dict(meta),
            'external_refs': ext, 'end_ok': r.p == end, 'identifiers': idents, 'plain_identifiers': plain}


def img_dims(b):
    if b[:8] == b'\x89PNG\r\n\x1a\n':
        return list(struct.unpack_from('>II', b, 16)), 'png'
    if b[:3] == b'GIF':
        return list(struct.unpack_from('<HH', b, 6)), 'gif'
    p = 0
    n = len(b)
    while p + 9 <= n:
        if b[p] != 0xFF:
            p += 1
            continue
        m = b[p + 1]
        if m == 0xFF:
            p += 1
            continue
        if m in (0xD8, 0xD9, 0x01) or 0xD0 <= m <= 0xD7:
            p += 2
            continue
        ln = (b[p + 2] << 8) | b[p + 3]
        if m in (0xC0, 0xC1, 0xC2):
            return [(b[p + 7] << 8) | b[p + 8], (b[p + 5] << 8) | b[p + 6]], 'jpeg'
        if m == 0xDA:
            break
        p += 2 + ln
    return None, 'jpeg'


def classify_shape(d, tp, code):
    p = tp + 2
    _, p = read_rect(d, p)
    if code == 83:
        _, p = read_rect(d, p)
        p += 1
    rgba = code in (32, 83)
    n = d[p]
    p += 1
    if n == 0xFF and code != 2:
        n = u16(d, p)
        p += 2
    kinds = Counter()
    for _ in range(n):
        t = d[p]
        p += 1
        if t == 0x00:
            p += 4 if rgba else 3
            kinds['solid'] += 1
        elif t in (0x10, 0x12, 0x13):
            p = skip_matrix(d, p)[0]
            ng = d[p] & 0x0F
            p += 1 + ng * (5 if rgba else 4)
            if t == 0x13:
                p += 2
            kinds['gradient'] += 1
        elif t in (0x40, 0x41, 0x42, 0x43):
            p += 2
            p = skip_matrix(d, p)[0]
            kinds['bitmap'] += 1
        else:
            raise ValueError('unknown fill style 0x%02x' % t)
    nl = d[p]
    p += 1
    if nl == 0xFF and code != 2:
        nl = u16(d, p)
    if n == 0 and nl == 0:
        return 'empty'
    if kinds['bitmap'] and not kinds['solid'] and not kinds['gradient'] and nl == 0:
        return 'bitmap-fill only'
    if kinds['bitmap']:
        return 'mixed vector+bitmap'
    return 'vector'


def parse_edittext(d, tp, te):
    p = tp
    cid = u16(d, p)
    p += 2
    _, p = read_rect(d, p)
    f1 = d[p]
    f2 = d[p + 1]
    p += 2
    out = {'id': cid, 'html': bool(f2 & 0x02), 'readonly': bool(f1 & 0x08), 'embedded_font': bool(f2 & 0x01),
           'multiline': bool(f1 & 0x20), 'autosize': bool(f2 & 0x40)}
    if f1 & 0x01:
        out['font_id'] = u16(d, p)
        p += 2
    if f2 & 0x80:
        _, p = cstr(d, p, te)
    if f1 & 0x01:
        out['font_height'] = u16(d, p) / 20.0
        p += 2
    if f1 & 0x04:
        p += 4
    if f1 & 0x02:
        p += 2
    if f2 & 0x20:
        p += 9
    out['variable'], p = cstr(d, p, te)
    if f1 & 0x80:
        out['text'], p = cstr(d, p, te)
    return out


def new_ctx(cid, frames):
    return {'id': cid, 'frames': frames, 'labels': [], 'script_frames': 0, 'script_bytes': 0, 'place': 0,
            'names': Counter(), 'start_sounds': 0, 'stream_bytes': 0, 'removes': 0}


def analyze(name, raw):
    info = {'path': name, 'size': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()}
    sig = bytes(raw[:3])
    if sig not in (b'FWS', b'CWS', b'ZWS') or len(raw) < 21:
        info['error'] = 'not a SWF (signature %r)' % sig
        return info
    ver = raw[3]
    flen = u32(raw, 4)
    limit = min(max(flen, 64), MAX_BODY)
    if sig == b'FWS':
        d = raw[8:]
    elif sig == b'CWS':
        d = zlib.decompressobj().decompress(raw[8:], limit)
    else:
        pr = raw[12]
        lc = pr % 9
        pr //= 9
        dec = lzma.LZMADecompressor(lzma.FORMAT_RAW, filters=[{
            'id': lzma.FILTER_LZMA1, 'lc': lc, 'lp': pr % 5, 'pb': pr // 5, 'dict_size': u32(raw, 13)}])
        d = dec.decompress(raw[17:], limit)
    rect, p = read_rect(d, 0)
    fps = u16(d, p) / 256.0
    frames = u16(d, p + 2)
    p += 4
    info.update(signature=sig.decode(), swf_version=ver, uncompressed=len(d) + 8, declared_length=flen,
                stage=[(rect[1] - rect[0]) / 20.0, (rect[3] - rect[2]) / 20.0], fps=fps, frames=frames)

    T = Counter()        # top-level tags
    TB = Counter()       # top-level tag bytes
    NT = Counter()       # tags nested in sprites
    unknown = Counter()
    tag_errors = Counter()
    acc = new_acc()
    origin = Counter()
    origin_blocks = Counter()
    exports = {}
    init_bytes = Counter()
    imports = []
    sprites = {}
    sounds = []
    bitmaps = []
    shapes = Counter()
    shape_bytes = Counter()
    fonts = []
    font_names = {}
    edits = []
    place = Counter()
    filt = Counter()
    blend = Counter()
    events = Counter()
    misc = {}
    buttons = {'count': 0, 'with_actions': 0}
    abcs = []
    kinds = {}
    binaries = []
    main = new_ctx(0, frames)

    def run(a, b, where, ctx=None):
        before = acc['bytes']
        scan_actions(d, a, b, acc)
        n = acc['bytes'] - before
        origin[where] += n
        origin_blocks[where] += 1
        if ctx is not None:
            ctx['script_bytes'] += n

    def do_place(code, tp, te, ctx):
        place['total'] += 1
        ctx['place'] += 1
        if code == 4:
            return
        p = tp
        f1 = d[p]
        p += 1
        f2 = 0
        if code == 70:
            f2 = d[p]
            p += 1
            place['PlaceObject3'] += 1
        p += 2
        if code == 70 and ((f2 & 0x08) or ((f2 & 0x10) and (f1 & 0x02))):
            _, p = cstr(d, p, te)
        if f1 & 0x02:
            p += 2
        elif f1 & 0x01:
            place['moves (tween steps)'] += 1
        if f1 & 0x04:
            p, hs, hr = skip_matrix(d, p)
            if hs:
                place['scaled'] += 1
            if hr:
                place['rotated/skewed'] += 1
        if f1 & 0x08:
            p, ha, _hm = skip_cxform_alpha(d, p)
            place['colour transform'] += 1
            if ha:
                place['colour transform with add terms'] += 1
        if f1 & 0x10:
            p += 2
        if f1 & 0x20:
            nm, p = cstr(d, p, te)
            place['named instances'] += 1
            ctx['names'][nm] += 1
        if f1 & 0x40:
            p += 2
            place['masks (clip depth)'] += 1
        if code == 70:
            if f2 & 0x01:
                ids, p = read_filters(d, p)
                place['with filters'] += 1
                for i in ids:
                    filt[FILTERS.get(i, str(i))] += 1
            if f2 & 0x02:
                blend[BLEND.get(d[p], str(d[p]))] += 1
                p += 1
            if f2 & 0x04:
                p += 1
                place['cacheAsBitmap'] += 1
            if f2 & 0x20:
                p += 1
            if f2 & 0x40:
                p += 4
        if f1 & 0x80:
            place['with clip actions'] += 1
            w = 4 if ver >= 6 else 2
            p += 2 + w
            while p + w <= te:
                fl = u32(d, p) if w == 4 else u16(d, p)
                p += w
                if fl == 0:
                    break
                size = u32(d, p)
                p += 4
                rec_end = min(p + size, te)
                q = p + 1 if (w == 4 and fl & 0x020000) else p
                for bit, ev in CLIP_EVENTS:
                    if fl & bit:
                        events[ev] += 1
                run(q, rec_end, 'clip event handlers', ctx)
                p = rec_end

    def walk(p, end, ctx, top):
        frame = 0
        for code, tp, ln in iter_tags(d, p, end):
            te = tp + ln
            if te > end:
                tag_errors['overrun:%d' % code] += 1
                break
            if top:
                T[code] += 1
                TB[code] += ln
            else:
                NT[code] += 1
            if code not in TAG:
                unknown[code] += 1
                continue
            try:
                if code in DEFINE_KIND and ln >= 2:
                    kinds[u16(d, tp)] = DEFINE_KIND[code]
                if code == 1:
                    frame += 1
                elif code in (82, 72):
                    q = tp
                    if code == 82:
                        _, q = cstr(d, tp + 4, te)
                    try:
                        abcs.append(parse_abc(d, q, te))
                    except Exception as e:  # reported in the summary; the rest of the file is still read
                        misc.setdefault('abc_errors', []).append('%s: %s' % (type(e).__name__, e))
                elif code == 86:
                    rd = ABC(d, tp)
                    for _ in range(rd.u30()):
                        rd.u30()
                        _, rd.p = cstr(d, rd.p, te)
                    for _ in range(rd.u30()):
                        fr = rd.u30()
                        lab, rd.p = cstr(d, rd.p, te)
                        if [fr + 1, lab] not in ctx['labels']:
                            ctx['labels'].append([fr + 1, lab])
                elif code == 87:
                    head = bytes(d[tp + 6:tp + 14])
                    binaries.append({'id': u16(d, tp), 'bytes': ln - 6, 'head_hex': head.hex(),
                                     'head_ascii': ''.join(chr(c) if 32 <= c < 127 else '.' for c in head)})
                elif code == 41:
                    misc['product_info'] = {
                        'product': u32(d, tp), 'edition': u32(d, tp + 4), 'version': '%d.%d' % (d[tp + 8], d[tp + 9]),
                        'build': u32(d, tp + 10) | (u32(d, tp + 14) << 32),
                        'compiled_ms': u32(d, tp + 18) | (u32(d, tp + 22) << 32)}
                elif code == 43:
                    lab, _ = cstr(d, tp, te)
                    if [frame + 1, lab] not in ctx['labels']:
                        ctx['labels'].append([frame + 1, lab])
                elif code == 12:
                    ctx['script_frames'] += 1
                    run(tp, te, 'main timeline frames' if top else 'sprite timeline frames', ctx)
                elif code == 59:
                    sid = u16(d, tp)
                    before = acc['bytes']
                    run(tp + 2, te, 'init actions (classes)')
                    init_bytes[sid] += acc['bytes'] - before
                elif code in (4, 26, 70):
                    do_place(code, tp, te, ctx)
                elif code in (5, 28):
                    ctx['removes'] += 1
                elif code == 39:
                    sid = u16(d, tp)
                    sp = new_ctx(sid, u16(d, tp + 2))
                    sprites[sid] = sp
                    walk(tp + 4, te, sp, False)
                elif code == 14:
                    sid = u16(d, tp)
                    f = d[tp + 2]
                    rate = RATES[(f >> 2) & 3]
                    samples = u32(d, tp + 3)
                    sounds.append({'id': sid, 'format': SND_FMT.get(f >> 4, str(f >> 4)), 'rate': rate,
                                   'stereo': bool(f & 1), 'seconds': round(samples / rate, 2), 'bytes': ln - 7})
                elif code in (15, 89):
                    ctx['start_sounds'] += 1
                elif code in (18, 45):
                    ctx['stream_format'] = SND_FMT.get(d[tp + 1] >> 4, str(d[tp + 1] >> 4))
                elif code == 19:
                    ctx['stream_bytes'] += ln
                elif code in (56, 76):
                    n = u16(d, tp)
                    q = tp + 2
                    for _ in range(n):
                        cid = u16(d, q)
                        nm, q = cstr(d, q + 2, te)
                        if nm not in exports.setdefault(cid, []):
                            exports[cid].append(nm)
                elif code in (57, 71):
                    url, _ = cstr(d, tp, te)
                    imports.append(url)
                elif code == 9:
                    misc['background'] = '#%02x%02x%02x' % (d[tp], d[tp + 1], d[tp + 2])
                elif code == 69:
                    misc['file_attributes'] = d[tp]
                elif code == 77:
                    misc['metadata'] = d[tp:te].split(b'\0')[0].decode('utf-8', 'replace')[:600]
                elif code == 65:
                    misc['script_limits'] = [u16(d, tp), u16(d, tp + 2)]
                elif code == 24:
                    misc['protect'] = True
                elif code in (58, 64):
                    misc['enable_debugger'] = True
                elif code in (2, 22, 32, 83):
                    kind = classify_shape(d, tp, code)
                    shapes[kind] += 1
                    shape_bytes[kind] += ln
                elif code in (46, 84):
                    shapes['morph'] += 1
                    shape_bytes['morph'] += ln
                elif code in (6, 21, 35, 90, 20, 36):
                    bm = {'id': u16(d, tp), 'tag': TAG[code], 'bytes': ln}
                    if code in (20, 36):
                        bm['dims'] = [u16(d, tp + 3), u16(d, tp + 5)]
                        bm['kind'] = 'lossless+alpha' if code == 36 else 'lossless'
                    else:
                        s = tp + {6: 2, 21: 2, 35: 6, 90: 8}[code]
                        e = te
                        alpha = False
                        if code in (35, 90):
                            e = min(te, s + u32(d, tp + 2))
                            alpha = e < te
                        bm['dims'], k = img_dims(d[s:e])
                        bm['kind'] = k + ('+alpha' if alpha else '')
                    bitmaps.append(bm)
                elif code in (10, 48, 75, 91):
                    fo = {'id': u16(d, tp), 'tag': TAG[code]}
                    if code in (48, 75):
                        nl = d[tp + 4]
                        fo['name'] = d[tp + 5:tp + 5 + nl].rstrip(b'\0').decode('utf-8', 'replace')
                        fo['glyphs'] = u16(d, tp + 5 + nl)
                        fo['bold'] = bool(d[tp + 2] & 0x01)
                        fo['italic'] = bool(d[tp + 2] & 0x02)
                    elif code == 10 and ln > 4:
                        fo['glyphs'] = u16(d, tp + 2) // 2
                    fonts.append(fo)
                elif code in (13, 62):
                    nl = d[tp + 2]
                    font_names[u16(d, tp)] = d[tp + 3:tp + 3 + nl].rstrip(b'\0').decode('utf-8', 'replace')
                elif code == 88:
                    font_names[u16(d, tp)], _ = cstr(d, tp + 2, te)
                elif code == 37:
                    edits.append(parse_edittext(d, tp, te))
                elif code == 34:
                    buttons['count'] += 1
                    off = u16(d, tp + 3)
                    if off:
                        buttons['with_actions'] += 1
                        q = tp + 3 + off
                        while q + 4 <= te:
                            size = u16(d, q)
                            run(q + 4, min(q + size, te) if size else te, 'button handlers')
                            if size == 0:
                                break
                            q += size
                elif code == 7:
                    buttons['count'] += 1
                    q = tp + 2
                    while q < te and d[q] != 0:
                        q = skip_matrix(d, q + 5)[0]
                    if q + 2 < te:
                        buttons['with_actions'] += 1
                        run(q + 1, te, 'button handlers')
            except (ValueError, IndexError, struct.error, KeyError):
                tag_errors[TAG[code]] += 1

    walk(p, len(d), main, True)

    for fo in fonts:
        if 'name' not in fo and fo['id'] in font_names:
            fo['name'] = font_names[fo['id']]
    for s in sounds:
        s['linkage'] = exports.get(s['id'], [])
    classes = []
    linkage = []
    for cid, names in sorted(exports.items()):
        for nm in names:
            if nm.startswith('__Packages.'):
                classes.append({'name': nm[len('__Packages.'):], 'bytes': init_bytes.get(cid, 0)})
            else:
                kind = kinds.get(cid, 'document class' if cid == 0 else 'other')
                linkage.append({'id': cid, 'name': nm, 'kind': kind, 'init_bytes': init_bytes.get(cid, 0)})
    abc = None
    abc_strings = set()
    if abcs or misc.get('abc_errors'):
        merged = Counter()
        refs = set()
        for a in abcs:
            abc_strings |= a['strings']
            merged.update(a['metadata'])
            refs |= a['external_refs']
        abc = {'blocks': len(abcs), 'tag_bytes': TB[82] + TB[72], 'versions': sorted({a['version'] for a in abcs}),
               'classes': [c for a in abcs for c in a['classes']],
               'methods': sum(a['methods'] for a in abcs), 'bodies': sum(a['bodies'] for a in abcs),
               'code_bytes': sum(a['code_bytes'] for a in abcs),
               'closure_bytes': sum(a['closure_bytes'] for a in abcs),
               'script_bytes': sum(a['script_bytes'] for a in abcs), 'metadata': dict(merged),
               'external_refs': sorted(refs), 'errors': misc.get('abc_errors', []),
               'read_to_end': bool(abcs) and all(a['end_ok'] for a in abcs) and not misc.get('abc_errors'),
               'identifiers': sum(a['identifiers'] for a in abcs),
               'plain_identifiers': sum(a['plain_identifiers'] for a in abcs),
               'document_class': (exports.get(0) or [''])[0]}
    strings = sorted(acc['strings'] | acc['func_names'] | abc_strings)
    names = Counter()
    for c in [main] + list(sprites.values()):
        names.update(c['names'])
    sprite_list = []
    for sid, sp in sorted(sprites.items()):
        sprite_list.append({'id': sid, 'linkage': exports.get(sid, []), 'frames': sp['frames'],
                            'labels': sp['labels'], 'script_frames': sp['script_frames'],
                            'script_bytes': sp['script_bytes'], 'placements': sp['place'],
                            'named_children': sorted(sp['names']), 'start_sounds': sp['start_sounds'],
                            'stream_bytes': sp['stream_bytes']})
    info.update({
        'as3': bool(T[82] or T[72] or (misc.get('file_attributes', 0) & 0x08)),
        'tags': {TAG.get(k, 'tag%d' % k): v for k, v in sorted(T.items())},
        'tag_bytes': {TAG.get(k, 'tag%d' % k): v for k, v in sorted(TB.items())},
        'nested_tags': {TAG.get(k, 'tag%d' % k): v for k, v in sorted(NT.items())},
        'unknown_tags': {str(k): v for k, v in unknown.items()},
        'tag_errors': dict(tag_errors),
        'misc': misc,
        'script': {'bytes': acc['bytes'], 'by_origin': dict(origin), 'blocks': dict(origin_blocks),
                   'functions': acc['functions'], 'unknown_ops': acc['unknown_ops'],
                   'parse_errors': acc['parse_errors'], 'lists_without_end': acc['no_end'],
                   'trailing_bytes': acc['trailing'],
                   'ops': {OPS.get(k, 'op0x%02x' % k): v for k, v in sorted(acc['ops'].items())}},
        'abc': abc, 'binaries': binaries,
        'classes': classes, 'linkage': linkage, 'imports': imports,
        'main_timeline': {'frames': frames, 'labels': main['labels'], 'script_frames': main['script_frames'],
                          'script_bytes': main['script_bytes'], 'placements': main['place'],
                          'named_children': sorted(main['names']), 'start_sounds': main['start_sounds'],
                          'stream_bytes': main['stream_bytes']},
        'sprites': sprite_list,
        'placements': dict(place), 'filters': dict(filt), 'blend_modes': dict(blend), 'clip_events': dict(events),
        'instance_names': dict(names),
        'shapes': dict(shapes), 'shape_bytes': dict(shape_bytes),
        'bitmaps': bitmaps, 'sounds': sounds, 'fonts': fonts, 'edit_texts': edits, 'buttons': buttons,
        'static_texts': T[11] + T[33], 'video_streams': T[60], 'binary_data': T[87], 'scaling_grids': T[78],
        'strings': strings,
        'file_refs': sorted(s for s in strings if FILE_REF.search(s) or ('/' in s and ' ' not in s and len(s) > 2)),
    })
    return info


# ---------------------------------------------------------------------------------------------- report

def kb(n):
    return '%.0fK' % (n / 1024.0) if n >= 1024 else '%dB' % n


def fmt_counter(c, limit=None):
    items = sorted(c.items(), key=lambda kv: (-kv[1], str(kv[0])))
    extra = 0
    if limit and len(items) > limit:
        extra = len(items) - limit
        items = items[:limit]
    s = ', '.join('%s x%d' % (k, v) for k, v in items)
    if extra:
        s += ', ... +%d more' % extra
    return s or '-'


def clip_list(items, limit):
    items = list(items)
    if len(items) > limit:
        return ', '.join(items[:limit]) + ', ... +%d more' % (len(items) - limit)
    return ', '.join(items) or '-'


def para(out, label, text, width=148):
    lines = textwrap.wrap(text, width=width - 15, break_long_words=False, break_on_hyphens=False) or ['-']
    out.append('  %-11s: %s' % (label, lines[0]))
    for ln in lines[1:]:
        out.append('  %-11s  %s' % ('', ln))


def as_kind(r):
    if r['as3']:
        return 'AS3'
    if not r['script']['bytes']:
        return '-'
    return 'AS2' if r['classes'] else 'AS1/2'


def api_usage(strings, groups):
    have = set(strings)
    rows = []
    for group, words in groups:
        hit = [w for w in words if w in have]
        if hit:
            rows.append((group, hit))
    return rows


def code_stats(r):
    a = r.get('abc')
    if a:
        return a['code_bytes'], len(a['classes']), a['bodies']
    return r['script']['bytes'], len(r['classes']), r['script']['functions']


def pkg_table(classes):
    by = {}
    for c in classes:
        by.setdefault(c['package'] or '(top level)', []).append(c)
    return sorted(by.items(), key=lambda kv: (-sum(c['code_bytes'] for c in kv[1]), kv[0]))


def refs_text(refs, per_pkg):
    by = {}
    for x in refs:
        pkg, _, nm = x.rpartition('.')
        by.setdefault(pkg, []).append(nm)
    return '; '.join('%s {%s}' % (k, clip_list(sorted(v), per_pkg)) for k, v in sorted(by.items())) or '-'


def abc_detail(a, out):
    cls = a['classes']
    pct = 100.0 * a['plain_identifiers'] / a['identifiers'] if a['identifiers'] else 100.0
    para(out, 'script', 'AS3 (ABC %s): %d block(s), %s; %d classes (%d interfaces); %d methods, %d with a body; '
         'method code %s (of which anonymous functions %s, script init %s); document class %s; ABC read to the '
         'end: %s; plain identifiers %.0f%%%s'
         % ('/'.join(a['versions']) or '?', a['blocks'], kb(a['tag_bytes']), len(cls),
            sum(1 for c in cls if c['interface']), a['methods'], a['bodies'], kb(a['code_bytes']),
            kb(a['closure_bytes']), kb(a['script_bytes']), a['document_class'] or '-',
            'yes' if a['read_to_end'] else 'NO', pct,
            '; ERRORS: ' + '; '.join(a['errors']) if a['errors'] else ''))
    table = pkg_table(cls)
    if table:
        para(out, 'packages', '%d: %s' % (len(table), clip_list(
            ['%s [%d, %s]' % (k, len(v), kb(sum(c['code_bytes'] for c in v))) for k, v in table], 45)))
    big = [c for c in sorted(cls, key=lambda c: -c['code_bytes']) if c['code_bytes'] >= 1024][:30]
    if big:
        para(out, 'big classes', ', '.join('%s (%s, %d methods)' % (
            c['name'], kb(c['code_bytes']), c['methods'] + c['accessors'] + c['static_methods']) for c in big))
    fs = [c for c in cls if c['frame_scripts']]
    if fs:
        para(out, 'frame code', '%d frame script(s): %s' % (sum(c['frame_scripts'] for c in fs), clip_list(
            ['%s x%d' % (c['name'], c['frame_scripts']) for c in fs], 40)))
    if a['external_refs']:
        para(out, 'uses', refs_text(a['external_refs'], 45))
    if a['metadata']:
        para(out, 'metadata', fmt_counter(a['metadata']))


def detail(r, out):
    out.append('')
    out.append('=' * 110)
    out.append('DETAIL  %s' % r['path'])
    out.append('=' * 110)
    m = r['misc']
    out.append('  header     : %s v%d, %s -> %s unpacked, stage %gx%g px, %g fps, %d main-timeline frame(s), bg %s'
               % (r['signature'], r['swf_version'], kb(r['size']), kb(r['uncompressed']), r['stage'][0],
                  r['stage'][1], r['fps'], r['frames'], m.get('background', '-')))
    flags = [k for k in ('protect', 'enable_debugger') if m.get(k)]
    if r['unknown_tags']:
        flags.append('unknown tags ' + fmt_counter(r['unknown_tags']))
    if r['tag_errors']:
        flags.append('tag parse errors ' + fmt_counter(r['tag_errors']))
    if r['imports']:
        flags.append('imports ' + ', '.join(r['imports']))
    pi = m.get('product_info')
    if pi:
        try:
            when = datetime.datetime.fromtimestamp(pi['compiled_ms'] / 1000.0, datetime.timezone.utc).strftime(
                '%Y-%m-%d')
        except (OverflowError, OSError, ValueError):
            when = '?'
        flags.append('compiler stamp: product %d, edition %d, SDK %s build %d, compiled %s'
                     % (pi['product'], pi['edition'], pi['version'], pi['build'], when))
    if flags:
        para(out, 'flags', '; '.join(flags))
    para(out, 'tags', fmt_counter(r['tags']))
    para(out, 'tag bytes', ', '.join('%s %s' % (k, kb(v)) for k, v in
                                     sorted(r['tag_bytes'].items(), key=lambda kv: -kv[1])[:10] if v >= 1024))
    s = r['script']
    if r.get('abc'):
        abc_detail(r['abc'], out)
    if s['bytes'] or not r.get('abc'):
        para(out, 'avm1 script', '%s %s of bytecode, %d functions, %d classes; by origin: %s; unknown opcodes %d, '
             'parse errors %d, lists without End %d, trailing bytes %d'
             % (as_kind(r), kb(s['bytes']), s['functions'], len(r['classes']),
                ', '.join('%s %s in %d block(s)' % (k, kb(v), s['blocks'][k])
                          for k, v in sorted(s['by_origin'].items())) or '-',
                s['unknown_ops'], s['parse_errors'], s['lists_without_end'], s['trailing_bytes']))
    if r['classes']:
        para(out, 'classes', clip_list(['%s (%s)' % (c['name'], kb(c['bytes'])) for c in
                                        sorted(r['classes'], key=lambda c: c['name'])], 120))
    by_kind = {}
    for l in r['linkage']:
        if l['kind'] != 'sound':
            by_kind.setdefault(l['kind'], []).append(l['name'])
    if by_kind:
        para(out, 'symbols', '; '.join('%s x%d: %s' % (k, len(v), clip_list(v, 70 if k == 'sprite' else 20))
                                       for k, v in sorted(by_kind.items())))
    if r['binaries']:
        para(out, 'binary data', ', '.join('#%d %s starts "%s"' % (b['id'], kb(b['bytes']), b['head_ascii'])
                                           for b in r['binaries']))
    mt = r['main_timeline']
    para(out, 'main line', '%d frame(s), %d with scripts (%s), %d placements, labels: %s; named children: %s'
         % (mt['frames'], mt['script_frames'], kb(mt['script_bytes']), mt['placements'],
            clip_list(['%s@%d' % (l[1], l[0]) for l in mt['labels']], 40), clip_list(mt['named_children'], 40)))
    sp = r['sprites']
    if sp:
        multi = [x for x in sp if x['frames'] > 1]
        para(out, 'sprites', '%d (%d multi-frame, %d frames in total, longest %d); %d with frame scripts (%s), '
             '%d with labels, %d with named children'
             % (len(sp), len(multi), sum(x['frames'] for x in sp), max(x['frames'] for x in sp),
                sum(1 for x in sp if x['script_frames']), kb(sum(x['script_bytes'] for x in sp)),
                sum(1 for x in sp if x['labels']), sum(1 for x in sp if x['named_children'])))
        top = sorted(multi, key=lambda x: -x['frames'])[:12]
        if top:
            para(out, 'longest', ', '.join('%s:%df' % ('/'.join(x['linkage']) or '#%d' % x['id'], x['frames'])
                                           for x in top))
        labelled = [x for x in sp if x['labels']]
        if labelled:
            para(out, 'labels', clip_list(['%s[%s]' % ('/'.join(x['linkage']) or '#%d' % x['id'],
                                                       ' '.join(l[1] for l in x['labels'][:14])) for x in labelled],
                                          24))
    if r['placements']:
        para(out, 'placements', fmt_counter(r['placements']))
    extras = []
    if r['filters']:
        extras.append('filters: ' + fmt_counter(r['filters']))
    if r['blend_modes']:
        extras.append('blend modes: ' + fmt_counter(r['blend_modes']))
    if r['clip_events']:
        extras.append('clip events: ' + fmt_counter(r['clip_events']))
    if extras:
        para(out, 'effects', '; '.join(extras))
    if r['instance_names']:
        para(out, 'inst. names', '%d distinct: %s' % (len(r['instance_names']), fmt_counter(r['instance_names'], 60)))
    if r['shapes']:
        para(out, 'shapes', ', '.join('%s x%d (%s)' % (k, v, kb(r['shape_bytes'].get(k, 0)))
                                      for k, v in sorted(r['shapes'].items())))
    bm = r['bitmaps']
    if bm:
        kinds = Counter(b['kind'] for b in bm)
        dims = [b['dims'] for b in bm if b.get('dims')]
        area = sum(w * h for w, h in dims)
        big = sorted(dims, key=lambda wh: -wh[0] * wh[1])[:6]
        para(out, 'bitmaps', '%d (%s), %s; pixel area %.1f Mpx (= %.1f atlas pages of 2048x2048); largest %s'
             % (len(bm), fmt_counter(kinds), kb(sum(b['bytes'] for b in bm)), area / 1e6, area / (2048.0 * 2048.0),
                ', '.join('%dx%d' % (w, h) for w, h in big)))
    sn = r['sounds']
    if sn:
        para(out, 'sounds', '%d event sounds, %s, %.0f s in total; formats: %s'
             % (len(sn), kb(sum(x['bytes'] for x in sn)), sum(x['seconds'] for x in sn),
                fmt_counter(Counter('%s %dHz %s' % (x['format'], x['rate'], 'stereo' if x['stereo'] else 'mono')
                                    for x in sn))))
        para(out, 'sound list', clip_list(['%s %.1fs' % ('/'.join(x['linkage']) or '#%d' % x['id'], x['seconds'])
                                           for x in sn], 90))
    streams = [x for x in [mt] + sp if x['stream_bytes']]
    if streams:
        para(out, 'stream snd', '%d timeline(s) carry streaming sound, %s'
             % (len(streams), kb(sum(x['stream_bytes'] for x in streams))))
    if r['fonts']:
        para(out, 'fonts', ', '.join('%s (%s glyphs%s%s)' % (f.get('name', '?'), f.get('glyphs', '?'),
                                                             ', bold' if f.get('bold') else '',
                                                             ', italic' if f.get('italic') else '')
                                     for f in r['fonts']))
    et = r['edit_texts']
    if et or r['static_texts']:
        para(out, 'text', '%d static text block(s), %d dynamic field(s) (%d html, %d with embedded font); '
             'variables: %s' % (r['static_texts'], len(et), sum(1 for e in et if e['html']),
                                sum(1 for e in et if e['embedded_font']),
                                clip_list(sorted({e['variable'] for e in et if e.get('variable')}), 30)))
        texts = sorted({re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', e['text'])).strip() for e in et if e.get('text')})
        texts = [t for t in texts if t]
        if texts:
            para(out, 'field text', clip_list(['"%s"' % t[:60] for t in texts], 40))
    if r['buttons']['count']:
        para(out, 'buttons', '%d (%d with handlers)' % (r['buttons']['count'], r['buttons']['with_actions']))
    odd = []
    for key, label in (('video_streams', 'video streams'), ('binary_data', 'binary data blobs'),
                       ('scaling_grids', '9-slice grids')):
        if r[key]:
            odd.append('%s x%d' % (label, r[key]))
    if odd:
        para(out, 'other', ', '.join(odd))
    traps = {k: r['script']['ops'][k] for k in TRAP_OPS if k in r['script']['ops']}
    if traps:
        para(out, 'opcodes', fmt_counter(traps))
    if r['file_refs']:
        para(out, 'file refs', clip_list(['"%s"' % x[:90] for x in r['file_refs']], 60))


def build_summary(zpath, zsha, results, others, prefix, exclude):
    out = []
    ok = [r for r in results if 'error' not in r]
    out.append('SWF INVENTORY   %s' % zpath)
    out.append('zip sha256 %s   %d swf member(s), %d other file(s)' % (zsha, len(results), len(others)))
    if others:
        out.append('other files: ' + clip_list(others, 20))
    out.append('')
    out.append('OVERVIEW')
    head = '%-52s %-7s %8s %8s %-10s %5s %6s %-6s %7s %6s %7s %7s %6s %6s %8s %7s %5s' % (
        'path', 'sig/ver', 'packed', 'unpacked', 'stage', 'fps', 'frames', 'script', 'sprites', 'vector', 'bmpfill',
        'bitmaps', 'sounds', 'fonts', 'code', 'classes', 'funcs')
    out.append(head)
    out.append('-' * len(head))
    for r in results:
        if 'error' in r:
            out.append('%-52s ERROR %s' % (r['path'][-52:], r['error']))
            continue
        out.append('%-52s %-7s %8s %8s %-10s %5g %6d %-6s %7d %6d %7d %7d %6d %6d %8s %7d %5d' % (
            r['path'][-52:], '%s/%d' % (r['signature'], r['swf_version']), kb(r['size']), kb(r['uncompressed']),
            '%gx%g' % tuple(r['stage']), r['fps'], r['frames'], as_kind(r), len(r['sprites']),
            r['shapes'].get('vector', 0) + r['shapes'].get('mixed vector+bitmap', 0) + r['shapes'].get('morph', 0),
            r['shapes'].get('bitmap-fill only', 0), len(r['bitmaps']), len(r['sounds']), len(r['fonts']),
            kb(code_stats(r)[0]), code_stats(r)[1], code_stats(r)[2]))
    for r in ok:
        if r['path'].startswith(prefix):
            detail(r, out)

    game = [r for r in ok if r['path'].startswith(prefix) and not (exclude and exclude in r['path'])]
    if game:
        out.append('')
        out.append('=' * 110)
        out.append('TOTALS for members under "%s"%s (%d files)'
                   % (prefix, ' without "%s"' % exclude if exclude else '', len(game)))
        out.append('=' * 110)
        ops = Counter()
        strings = set()
        origin = Counter()
        place = Counter()
        shapes = Counter()
        shape_bytes = Counter()
        filt = Counter()
        blend = Counter()
        events = Counter()
        for r in game:
            ops.update(r['script']['ops'])
            strings.update(r['strings'])
            origin.update(r['script']['by_origin'])
            place.update(r['placements'])
            shapes.update(r['shapes'])
            shape_bytes.update(r['shape_bytes'])
            filt.update(r['filters'])
            blend.update(r['blend_modes'])
            events.update(r['clip_events'])
        allsp = [x for r in game for x in r['sprites']]
        allbm = [b for r in game for b in r['bitmaps']]
        allsn = [x for r in game for x in r['sounds']]
        area = sum(b['dims'][0] * b['dims'][1] for b in allbm if b.get('dims'))
        para(out, 'size', '%s packed, %s unpacked' % (kb(sum(r['size'] for r in game)),
                                                      kb(sum(r['uncompressed'] for r in game))))
        acls = {}
        for r in game:
            for c in (r['abc']['classes'] if r.get('abc') else []):
                key = (c['package'], c['name'])
                if key not in acls or c['code_bytes'] > acls[key]['code_bytes']:
                    acls[key] = c
        with_abc = [r for r in game if r.get('abc')]
        if with_abc:
            cl = list(acls.values())
            para(out, 'AS3 code', '%d distinct classes (%d interfaces) in %d files; %d methods with a body; method '
                 'code %s in total (anonymous functions %s); %d distinct strings; frame scripts %d'
                 % (len(cl), sum(1 for c in cl if c['interface']), len(with_abc),
                    sum(r['abc']['bodies'] for r in with_abc), kb(sum(r['abc']['code_bytes'] for r in with_abc)),
                    kb(sum(r['abc']['closure_bytes'] for r in with_abc)), len(strings),
                    sum(c['frame_scripts'] for c in cl)))
            out.append('  packages [classes, method code] and their classes (size shown from 1K up):')
            for pkg, cs in pkg_table(cl):
                names = ['%s%s' % (c['name'], '(%s)' % kb(c['code_bytes']) if c['code_bytes'] >= 1024 else '')
                         for c in sorted(cs, key=lambda c: (-c['code_bytes'], c['name']))]
                para(out, '', '%s [%d, %s]: %s' % (pkg, len(cs), kb(sum(c['code_bytes'] for c in cs)),
                                                  clip_list(names, 90)))
            para(out, 'uses', refs_text(sorted({x for r in with_abc for x in r['abc']['external_refs']}), 90))
            meta = Counter()
            for r in with_abc:
                meta.update(r['abc']['metadata'])
            para(out, 'metadata', fmt_counter(meta))
        if sum(r['script']['bytes'] for r in game):
            para(out, 'avm1 script', '%s of AVM1 bytecode, %d functions, %d classes; by origin: %s'
                 % (kb(sum(r['script']['bytes'] for r in game)), sum(r['script']['functions'] for r in game),
                    sum(len(r['classes']) for r in game),
                    ', '.join('%s %s' % (k, kb(v)) for k, v in sorted(origin.items()))))
        para(out, 'health', 'ABC blocks not read to the end %d of %d files, plain identifiers %.0f%%; AVM1: unknown '
             'opcodes %d, action parse errors %d, lists without End %d, trailing bytes %d; unknown tags %d, tag '
             'parse errors %d'
             % (sum(1 for r in with_abc if not r['abc']['read_to_end']), len(with_abc),
                100.0 * sum(r['abc']['plain_identifiers'] for r in with_abc)
                / max(sum(r['abc']['identifiers'] for r in with_abc), 1),
                sum(r['script']['unknown_ops'] for r in game), sum(r['script']['parse_errors'] for r in game),
                sum(r['script']['lists_without_end'] for r in game),
                sum(r['script']['trailing_bytes'] for r in game), sum(len(r['unknown_tags']) for r in game),
                sum(sum(r['tag_errors'].values()) for r in game)))
        para(out, 'sprites', '%d (%d multi-frame, %d frames in total); %d with frame scripts, %d with labels'
             % (len(allsp), sum(1 for x in allsp if x['frames'] > 1), sum(x['frames'] for x in allsp),
                sum(1 for x in allsp if x['script_frames']), sum(1 for x in allsp if x['labels'])))
        para(out, 'placements', fmt_counter(place))
        para(out, 'effects', 'filters: %s; blend modes: %s; clip events: %s'
             % (fmt_counter(filt), fmt_counter(blend), fmt_counter(events)))
        para(out, 'shapes', ', '.join('%s x%d (%s)' % (k, v, kb(shape_bytes.get(k, 0)))
                                      for k, v in sorted(shapes.items())) or '-')
        para(out, 'bitmaps', '%d (%s), %s; pixel area %.1f Mpx (= %.1f atlas pages of 2048x2048)'
             % (len(allbm), fmt_counter(Counter(b['kind'] for b in allbm)), kb(sum(b['bytes'] for b in allbm)),
                area / 1e6, area / (2048.0 * 2048.0)))
        para(out, 'sounds', '%d event sounds, %s, %.0f s; formats: %s'
             % (len(allsn), kb(sum(x['bytes'] for x in allsn)), sum(x['seconds'] for x in allsn),
                fmt_counter(Counter('%s %dHz %s' % (x['format'], x['rate'], 'stereo' if x['stereo'] else 'mono')
                                    for x in allsn))))
        para(out, 'fonts', clip_list(sorted({'%s (%s glyphs)' % (f.get('name', '?'), f.get('glyphs', '?'))
                                             for r in game for f in r['fonts']}), 40))
        out.append('  API names found in the bytecode string tables:')
        for group, hit in api_usage(strings, AS3_API_GROUPS if with_abc else API_GROUPS):
            para(out, '', '%s: %s' % (group, ', '.join(hit)))
        if ops:
            para(out, 'opcodes', fmt_counter({k: ops[k] for k in TRAP_OPS if k in ops}))
        refs = sorted({x for r in game for x in r['file_refs']})
        para(out, 'file refs', clip_list(['"%s"' % x[:90] for x in refs], 120))
    return out


def main():
    if len(sys.argv) < 3:
        print(__doc__, flush=True)
        return 2
    zpath, out_dir = sys.argv[1], sys.argv[2]
    prefix = sys.argv[3] if len(sys.argv) > 3 else 'games/'
    exclude = sys.argv[4] if len(sys.argv) > 4 else ''
    if not os.path.isfile(zpath):
        print('ERROR: archive not found: %s' % zpath, flush=True)
        return 2
    if not zipfile.is_zipfile(zpath):
        print('ERROR: not a zip archive: %s' % zpath, flush=True)
        return 2
    os.makedirs(out_dir, exist_ok=True)
    jpath = os.path.join(out_dir, 'inventory.json')
    spath = os.path.join(out_dir, 'summary.txt')
    for pth in (jpath, spath):  # a failed run must not leave old results that look current
        if os.path.exists(pth):
            os.remove(pth)
    h = hashlib.sha256()
    with open(zpath, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    results = []
    with zipfile.ZipFile(zpath) as z:
        members = [m for m in z.infolist() if not m.is_dir()]
        others = [m.filename for m in members if not m.filename.lower().endswith('.swf')]
        for m in members:
            if not m.filename.lower().endswith('.swf'):
                continue
            if m.file_size > MAX_MEMBER:
                results.append({'path': m.filename, 'size': m.file_size, 'error': 'member too large, skipped'})
                continue
            raw = z.read(m)
            try:
                results.append(analyze(m.filename, raw))
            except Exception as e:  # one bad file must not hide the others; it is reported and fails the run
                results.append({'path': m.filename, 'size': len(raw), 'error': '%s: %s' % (type(e).__name__, e)})
            del raw
    summary = build_summary(zpath, h.hexdigest(), results, others, prefix, exclude)
    # newline='\n': the same bytes on every platform, so reruns can be compared by hash
    with open(jpath, 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'archive': zpath, 'archive_sha256': h.hexdigest(), 'other_files': others, 'swfs': results}, f,
                  indent=1, ensure_ascii=False)
    with open(spath, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(summary) + '\n')
    failed = [r['path'] for r in results if 'error' in r]
    peak = ''
    try:
        import memguard  # only importable when run through the guarded runner
        peak = ', peak memory %s MB' % memguard.tree_mb()
    except Exception:
        pass
    print('%d swf analysed, %d failed%s' % (len(results), len(failed), peak), flush=True)
    for pth in failed:
        print('  FAILED %s' % pth, flush=True)
    print('wrote %s (%d lines)' % (spath, len(summary)), flush=True)
    print('wrote %s' % jpath, flush=True)
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
