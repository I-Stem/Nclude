import { NextFunction, Request, Response } from "express";
import jwt, { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";
import { IUser } from "../models/user";
import { HttpStatusCode } from "axios";

export interface AuthenticatedRequest extends Request {
  user?: IUser;
}

const { JWT_SECRET, PRIVILAGE_KEY } = process.env;

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!JWT_SECRET) throw new Error("JWT_SECRET environment variable is not set");
    const secret = JWT_SECRET;
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1]; // Conventionally, the Authorization header contains 'Bearer TOKEN'
    if (!token) return res.status(401).send({ message: "Unauthorized" }); // No token, unauthorized

    jwt.verify(
      token,
      secret,
      (err: JsonWebTokenError | TokenExpiredError | null, user: any) => {
        if (err) {
          if (err instanceof TokenExpiredError) {
            return res
              .status(401)
              .send({ message: "Token has expired, Please Login again!" });
          } else {
            return res.status(403).send({ message: "Token can't be verified" });
          }
        }

        const userWithoutPassword = { ...user };
        delete userWithoutPassword.passwordHash;

        req.user = userWithoutPassword; // Add the user payload to the request object
        next(); // Proceed to the next middleware or request handler
      }
    );
  } catch (error: any) {
    console.log("error in middleware : ", error.message);
  }
};

export const authenticatePrivilageKey = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const privilageKey = PRIVILAGE_KEY;
    const authHeader = req.headers["authorization"];
    const key = authHeader && authHeader.split(" ")[1];

    if (privilageKey == key) {
      next();
    } else {
      return res
        .status(HttpStatusCode.Unauthorized)
        .send({ message: "Key Can't be authorized!" });
    }
  } catch (error: any) {
    console.log(
      "error in authenticatePrivilageKey middleware : ",
      error.message
    );
  }
};
