export class MergeAnonymousUserIntoUserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MergeAnonymousUserIntoUserError";
  }
}
