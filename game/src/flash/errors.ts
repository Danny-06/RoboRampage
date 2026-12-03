// ActionScript's top-level error classes that JavaScript does not have.
export class ArgumentError extends Error {
  override name = 'ArgumentError';
}

export class IllegalOperationError extends Error {
  override name = 'IllegalOperationError';
}
