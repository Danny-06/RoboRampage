// flash.display.DisplayObjectContainer.
//
// The child list is Flash's; the PixiJS view's children follow it. A timeline mask layer (clipDepth) masks the
// layers above it up to its clip depth: those children's views go into a group whose mask is the mask layer's
// view, applied as Flash draws masks (flashMask.ts). That group exists only in the PixiJS tree.
import { Container } from 'pixi.js';
import { Event } from '../events/Event';
import { setFlashMask } from './flashMask';
import { DisplayObject } from './DisplayObject';
import { InteractiveObject } from './InteractiveObject';

const MASK_GROUP = '__mask_group';

export class DisplayObjectContainer extends InteractiveObject {
  /** @internal */
  readonly _children: DisplayObject[] = [];
  mouseChildren = true;
  tabChildren = true;
  private _viewsDirty = false;

  get numChildren(): number {
    return this._children.length;
  }

  /** @internal */
  override _forEachChild(fn: (c: DisplayObject) => void): void {
    for (const c of this._children.slice()) fn(c);
  }

  addChild<T extends DisplayObject>(child: T): T {
    const last = this._children[this._children.length - 1];
    return this._insert(child, this._children.length, last ? last._displayDepth + 1 : 1);
  }

  addChildAt<T extends DisplayObject>(child: T, index: number): T {
    if (index < 0 || index > this._children.length)
      throw new RangeError(`addChildAt: index ${index} is out of range`);
    const below = this._children[index - 1];
    return this._insert(child, index, below ? below._displayDepth : 0);
  }

  /** Inserts at an index with a depth (timeline or code). @internal */
  _insert<T extends DisplayObject>(child: T, index: number, depth: number): T {
    if ((child as DisplayObject) === this) throw new Error('addChild: an object cannot be its own child');
    for (let p: DisplayObjectContainer | null = this._parent; p; p = p._parent)
      if (p === (child as DisplayObject))
        throw new Error('addChild: an object cannot be added to its own child');
    if (child._parent === this) {
      // Flash moves it: remove first, then insert at the index of the list without it.
      const at = this._children.indexOf(child);
      this._children.splice(at, 1);
      if (at < index) index--;
      this._children.splice(Math.min(index, this._children.length), 0, child);
      child._displayDepth = depth;
      this._syncViews();
      return child;
    }
    if (child._parent) child._parent.removeChild(child);
    this._children.splice(index, 0, child);
    child._displayDepth = depth;
    child._parent = this;
    this._syncViews();
    child.dispatchEvent(new Event(Event.ADDED, true));
    if (this._stageRef) child._setStage(this._stageRef);
    return child;
  }

  removeChild<T extends DisplayObject>(child: T): T {
    const i = this._children.indexOf(child);
    if (i < 0) throw new Error('removeChild: the object is not a child of this container');
    return this.removeChildAt(i) as T;
  }

  removeChildAt(index: number): DisplayObject {
    const child = this._children[index];
    if (!child) throw new RangeError(`removeChildAt: index ${index} is out of range`);
    // Flash sends removed and removedFromStage while the child is still in the list.
    child.dispatchEvent(new Event(Event.REMOVED, true));
    if (child._stageRef) child._setStage(null);
    const at = this._children.indexOf(child);
    if (at >= 0) this._children.splice(at, 1);
    child._parent = null;
    child.view.parent?.removeChild(child.view);
    this._syncViews();
    return child;
  }

  getChildAt(index: number): DisplayObject {
    const c = this._children[index];
    if (!c) throw new RangeError(`getChildAt: index ${index} is out of range`);
    return c;
  }

  getChildByName(name: string): DisplayObject | null {
    return this._children.find((c) => c.name === name) ?? null;
  }

  getChildIndex(child: DisplayObject): number {
    const i = this._children.indexOf(child);
    if (i < 0) throw new Error('getChildIndex: the object is not a child of this container');
    return i;
  }

  setChildIndex(child: DisplayObject, index: number): void {
    const from = this.getChildIndex(child);
    if (index < 0 || index >= this._children.length)
      throw new RangeError(`setChildIndex: index ${index} is out of range`);
    this._children.splice(from, 1);
    this._children.splice(index, 0, child);
    this._syncViews();
  }

  swapChildren(a: DisplayObject, b: DisplayObject): void {
    this.swapChildrenAt(this.getChildIndex(a), this.getChildIndex(b));
  }

  swapChildrenAt(i: number, j: number): void {
    const a = this.getChildAt(i);
    const b = this.getChildAt(j);
    this._children[i] = b;
    this._children[j] = a;
    const d = a._displayDepth;
    a._displayDepth = b._displayDepth;
    b._displayDepth = d;
    this._syncViews();
  }

  contains(child: DisplayObject | null): boolean {
    for (let o: DisplayObject | null = child; o; o = o._parent) if (o === this) return true;
    return false;
  }

  /** Index at which a timeline object of the given depth goes: below the first child of a greater depth. @internal */
  _indexForDepth(depth: number): number {
    const i = this._children.findIndex((c) => c._displayDepth > depth);
    return i < 0 ? this._children.length : i;
  }

  /** The child placed at a timeline depth, if any. @internal */
  _childAtDepth(depth: number): DisplayObject | undefined {
    return this._children.find((c) => c._displayDepth === depth);
  }

  /** Puts the views in the child list's order, with mask groups for clip layers. @internal */
  _syncViews(): void {
    this._viewsDirty = true;
    this._doSyncViews();
  }

  /** The PixiJS container that holds the children's views (a Sprite puts its graphics below them). @internal */
  protected _childHost(): Container {
    return this.view;
  }

  private _doSyncViews(): void {
    if (!this._viewsDirty) return;
    this._viewsDirty = false;
    const host = this._childHost();
    for (const v of host.removeChildren()) {
      if (v.label === MASK_GROUP) {
        setFlashMask(v, null);
        v.removeChildren();
        v.destroy();
      }
    }
    this._beforeChildViews(host);
    const kids = this._children;
    for (let i = 0; i < kids.length; i++) {
      const c = kids[i];
      if (c._clipDepth <= 0) {
        host.addChild(c.view);
        continue;
      }
      const group = new Container({ label: MASK_GROUP });
      host.addChild(c.view);
      while (i + 1 < kids.length && kids[i + 1]._displayDepth <= c._clipDepth) group.addChild(kids[++i].view);
      setFlashMask(group, c.view);
      host.addChild(group);
    }
  }

  /** Views that go below the children's (a Sprite's graphics). @internal */
  protected _beforeChildViews(_host: Container): void {}
}
