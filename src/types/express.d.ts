export interface DecodedUser {
  id: string | number;
  role?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: DecodedUser;
    }
  }
}