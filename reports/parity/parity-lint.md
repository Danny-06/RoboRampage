# Structural parity lint

Made by `tools/parity_lint.py` (PLAN.md section 8, rule 7). Advisory: for each ported class, the numbers, strings and member names of the decompiled original that the TypeScript does not have. Details, and what the port has that the original does not, are in `parity-lint.json`.

- Classes compared: 308
- Classes with something of the original missing: 28
- Files that could not be read: 0

| class | numbers missing | strings missing | members missing |
|---|---|---|---|
| `InputManager` |  |  | `hasOwnProperty` |
| `Main` |  | `#000000`, `60`, `600` |  |
| `com.earthbrowser.ebutils.MacMouseWheelHandler` | 12, 120 | `DOMMouseMove`, `DOMMouseScroll`, `embed`, `object`, `undefined` | `InitMacMouseWheel`, `browser`, `detail`, `externalMouseEvent`, `findSwf`, `getElementsByTagName`, `length`, `mac` (+11) |
| `com.miniclip.box2dgame.World` |  | `actor`, `damage` | `boxgame` |
| `com.miniclip.box2dgame.WorldContactListener` |  |  | `boxgame` |
| `com.miniclip.box2dgame.rendering.SpriteController` |  | `` |  |
| `com.miniclip.box2dgame.types.RegularPolygonDefinition` |  |  | `getVertices` |
| `com.miniclip.gameutils.AssetLoader` |  | `ready`, `url` |  |
| `com.miniclip.gameutils.LevelLoader` |  |  | `JSON`, `decode`, `json`, `miniclip`, `serialization` |
| `com.miniclip.scrapattack.GameWrapper` |  |  | `SetDebugDraw`, `SetDrawScale`, `SetFillAlpha`, `SetFlags`, `SetLineThickness`, `SetSprite`, `alpha`, `compo` (+1) |
| `com.miniclip.scrapattack.actors.BonusActor` |  |  | `_radius` |
| `com.miniclip.scrapattack.actors.Explosion` |  |  | `_radius`, `_velocity` |
| `com.miniclip.scrapattack.actors.bosses.states.BazookaAttackState` |  |  | `_elapsed` |
| `com.miniclip.scrapattack.actors.bosses.states.FlameAttackState` |  |  | `_elapsed` |
| `com.miniclip.scrapattack.controllers.HeroController` |  | `action`, `alt2Down`, `alt2Left`, `alt2Right`, `alt2Up`, `altAction`, `altDown`, `altLeft` (+11) |  |
| `com.miniclip.scrapattack.hud.HUD` | 10 |  |  |
| `com.miniclip.scrapattack.particles.SmokeEmitter` |  |  | `push` |
| `com.miniclip.scrapattack.particles.core.Emitter` |  |  | `getTime` |
| `com.miniclip.scrapattack.rendering.EffectsManager` |  |  | `getTime` |
| `com.miniclip.scrapattack.sound.soundpools.LimitedPool` |  |  | `getTime` |
| `com.miniclip.scrapattack.sound.soundpools.RandomPool` |  |  | `getTime` |
| `com.miniclip.scrapattack.utils.Statistics` |  |  | `substr` |
| `com.miniclip.scrapattack.utils.WaveCreator` | 20 | `cargo`, `details`, `duration`, `id`, `level`, `required`, `title`, `type` (+3) |  |
| `com.miniclip.scrapattack.utils.YoMeLoader` | 0.3, 2, 15, 30, 100, 200 |  | `COMPLETE`, `ERROR`, `READY`, `addChild`, `addEventListener`, `avatars`, `body`, `draw` (+15) |
| `events.MouseScrollDispatcher` |  | `function(){OnClientShow = function(){window.addEventListener('DOMMouseScroll', onScrolling, false);}}`, `function(){OnClientShow = function(){}}`, `function(){clearDelta = function(){delta = 0;}}`, `function(){getDelta = function(){return delta}}`, `function(){onScrolling = function(event){delta = event.detail;}}`, `function(){onScrolling = function(event){}`, `function(){var isFF = false;if (navigator.appVersion.indexOf("Mac")!=-1){if ( navigator.userAgent.toLowerCase().indexOf( "firefox" ) != -1 ) {isFF =  true;} }return isFF }` | `getTime` |
| `ru.etcs.events.GlobalMouseEvent` |  | ` ctrlKey=`, ` relatedObject=` | `__stageX`, `__stageY` |
| `ru.etcs.ui.GlobalMouse` |  | `0x`, `43575309DC020000789C9590C14EC24014456FA7C50E22220A764363E20EE3CEA50B480071019A901097A669274252A68456E5135CB1ECC68DDFE007F92B38AF039198886116CDBC7BDF3D6FFAE6C83D02A50FE0CC40BB0C755A6CB95C36CC4F06BC7DE114A18F5EE47B612B9252F8C9389290DE4460123DC7A2D7422C923BAA23D9918998DDCCA8F0C32826A94F4DEDE85502973A41C5AD278350CC545406EBA6E154FBC3E9DA5D19FDE865358C6EBFCC879110A176B3EBDACE4C7841D01BC789904AA13777E6FEC8934FEA79FA5F9016C1B187D5E146D34D2D70C64D3765CAA9D1D75A140103EC02469CCC70051273EF394AB8480B1B791DD81B3859CBB5A36996E1DEFFE0EC05A75E5627920DCEED8A2ACFC9CA77B55025A14BD97DCE6A691EB6A914CBE08581B3413AD88554DC463ADC8554DA463A5A946859661D2C1061E2A1F10F502B0C16CBE0E53FE1366C83767C9CCD39513BCE8357B4A66757070E9AAAFC068E7B8A4A` | `COMPLETE`, `bytes`, `completeHandler`, `connection`, `contentLoaderInfo`, `getTime`, `length`, `loadBytes` (+3) |
| `splashscreen_fla.DropShip_6` | 0.040971, 0.070731, 0.145881, 0.2, 0.235754, 0.268064, 0.271886, 0.300334 (+20) | `/_assets/assets.swf`, `DropShip`, `alphaMultiplier`, `blendMode`, `cacheAsBitmap`, `matrix3D`, `mcVersion`, `multiply` (+1) | `____motion_mcVersionaf1_mat3DVec__`, `____motion_mcVersionaf1_matArray__`, `__animArray_mcVersionaf1`, `__animFactory_mcVersionaf1`, `__motion_mcVersionaf1`, `addPropertyArray`, `addTargetInfo`, `duration` (+5) |
