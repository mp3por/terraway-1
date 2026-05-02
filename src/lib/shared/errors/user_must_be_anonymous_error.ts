export class UserMustBeAnonymousError extends Error {
  constructor(message = "User must be anonymous") {
    super(message);
    this.name = "UserMustBeAnonymousError";
  }
}
