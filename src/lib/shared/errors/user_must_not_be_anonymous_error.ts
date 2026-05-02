export class UserMustNotBeAnonymousError extends Error {
  constructor(message = "User must not be anonymous") {
    super(message);
    this.name = "UserMustNotBeAnonymousError";
  }
}
