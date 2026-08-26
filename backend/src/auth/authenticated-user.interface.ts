/** The user object attached to the request once the JWT has been verified. */
export interface AuthenticatedUser {
  id: number;
  email: string;
}

/** Payload embedded in the signed access token. */
export interface JwtPayload {
  sub: number;
  email: string;
}
