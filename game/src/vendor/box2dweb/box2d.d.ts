// The vendored box2dweb as a module. Its types are @types/box2d 0.0.39, copied unchanged into box2d-types.d.ts,
// which describes a global namespace `Box2D`; at run time there is no global, only this module's export.
/// <reference path="./box2d-types.d.ts" />
declare const Box2DModule: typeof Box2D;
export default Box2DModule;
