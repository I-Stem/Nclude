import { Request, Response } from "express";
import User from "../models/user";
import bcrypt from "bcryptjs";
import {
  checkIfEmailIsWhiteListed,
  checkIfNumberIsWhiteListed,
  generateToken,
  sendEmailForAccessRequestForLibrary,
} from "../services/utilsService";
import {
  sendOtp,
  sendOtpEmail,
  validateOtp,
  validateOtpEmail,
} from "../services/otpService";
import { uploadToS3Service } from "../services/awsService";
import axios, { HttpStatusCode } from "axios";
import UserInfo from "../models/userInfo";
import jwt, { JsonWebTokenError } from "jsonwebtoken";
import { sendAccountLinkingEmail } from "../services/notificationServices/emailNotificationService";
import { AuthenticatedRequest } from "../middleware/authMiddleware";

interface SendOtpRequestBody {
  phoneNumber?: string;
  email?: string;
  userType: "user" | "org" | "admin";
}

interface SignupRequestBody {
  userName: string | null;
  phoneNumber?: string;
  email?: string;
  password?: string;
  userType: "user" | "org" | "admin";
}

interface ValidateOtpRequestBody {
  phoneNumber?: string;
  email?: string;
  otp: string;
}

interface LoginRequestBody {
  email: string;
  password: string;
}

interface OtpLoginRequestBody {
  phoneNumber: string;
  otp: string;
}

interface RequestAccessRequestBody {
  userName: string;
  phoneNumber: string;
  email: string;
  disabilityType: string;
}

interface ResetPasswordRequestBody {
  newPassword: string;
}

//  Loading the evnironment variables
const { PRIVILAGE_KEY, JWT_SECRET } = process.env;

export const SendOtpController = async (req: Request, res: Response) => {
  try {
    const requestBody: SendOtpRequestBody = req.body as SendOtpRequestBody;

    const { phoneNumber, email, userType } = requestBody;

    if (!phoneNumber && !email) {
      return res.status(400).send({
        success: false,
        errorCode: "missing_contact_info",
        message: "Either phone number or email must be provided",
      });
    }

    if (phoneNumber) {
      if (phoneNumber.length !== 10) {
        return res.status(401).send({
          success: false,
          errorCode: "invalid_number",
          message:
            "Your number is not valid, please provide a 10 digit valid phone number",
        });
      }
      await sendOtp(phoneNumber);
      return res.status(200).send({
        success: true,
        message: "Otp sent successfully to phone number",
      });
    }

    if (email) {
      // Assuming sendOtpEmail is a function that sends OTP to the given email
      await sendOtpEmail(email);
      return res.status(200).send({
        success: true,
        message: "Otp sent successfully to email",
      });
    }
  } catch (error: any) {
    console.log("error in SendOtpController: ", error);
    res.status(500).send({
      success: false,
      message: "An error occurred while sending OTP",
    });
  }
};

export const userValidateOtpController = async (
  req: Request,
  res: Response
) => {
  try {
    const requestBody: ValidateOtpRequestBody =
      req.body as ValidateOtpRequestBody;

    const { phoneNumber, email, otp } = requestBody;

    if (!phoneNumber && !email) {
      return res.status(400).json({
        success: false,
        errorCode: "missing_contact_info",
        message: "Either phone number or email must be provided",
      });
    }

    let isValidOtp = false;

    if (phoneNumber) {
      const res = await validateOtp(phoneNumber, otp);
      if (res) isValidOtp = res;
    } else if (email) {
      const res2 = await validateOtpEmail(email, otp);
      if (res2) isValidOtp = res2;
    }

    if (!isValidOtp) {
      return res.status(400).json({
        success: false,
        errorCode: "OTP_MISMATCH",
        message: "OTP validation failed. Please try again.",
      });
    }
    res.status(200).json({ success: true, message: "Otp validation success!" });
  } catch (error: any) {
    console.log(`error in userValidateOtpController : ${error.message}`);
    res.status(500).json({ success: false, message: "Internal Server error" });
  }
};

export const userSignupController = async (req: Request, res: Response) => {
  try {
    const requestBody: SignupRequestBody = req.body as SignupRequestBody;

    const { phoneNumber, email, userName, password, userType } = requestBody;

    if (!phoneNumber && !email) {
      return res
        .status(HttpStatusCode.BadRequest)
        .send("Either Email and password or Phone Number must be provided.");
    }

    if (!userName) {
      return res
        .status(HttpStatusCode.BadRequest)
        .send("Please provide a User Name");
    }

    let isUserWhitelisted = false;

    let user = null;
    if (phoneNumber) {
      user = await User.findOne({ phoneNumber });
      // if(user){
      //   res.status(HttpStatusCode.BadRequest).send({success:false, message:"User with this phone Number already exists"});
      // }
      const rest = await checkIfNumberIsWhiteListed(phoneNumber);
      if (rest) isUserWhitelisted = true;
    }
    if (!user && email) {
      user = await User.findOne({ email });

      const rest = await checkIfEmailIsWhiteListed(email);
      if (rest) isUserWhitelisted = true;
    }

    if (user) {
      return res.status(400).send({
        success: false,
        message: "User with this Phone Number/Email already exists",
      });
    }

    const salt = await bcrypt.genSalt(10);
    let hashedPassword = "";
    if (password) {
      hashedPassword = await bcrypt.hash(password, salt);
    }
    const userBody: any = {
      userName: userName || null,
      passwordHash: hashedPassword || null,
      role: userType,
      scope: isUserWhitelisted ? "library" : "portal",
    };

    if (phoneNumber) {
      userBody.phoneNumber = phoneNumber;
    }
    if (email) {
      userBody.email = email;
    }

    let finalUser = {};

    if (requestBody.userType === "user") {
      finalUser = {
        ...userBody,
        isOrg: false,
      };
    } else if (requestBody.userType === "org") {
      finalUser = {
        ...userBody,
        isOrg: true,
      };
    } else if (requestBody.userType === "admin") {
      finalUser = {
        ...userBody,
        isOrg: false,
      };
    }

    const newUser = new User(finalUser);
    const result = await newUser.save();

    const token = await generateToken(result);

    return res.status(201).send({
      success: true,
      token,
      scope: result.scope,
      userId: result._id,
    });
  } catch (error: any) {
    console.log("error in userSignupController : ", error.message);
    res.status(500).send({
      success: false,
      message: "Internal Server error",
    });
  }
};

export const userLoginController = async (req: Request, res: Response) => {
  try {
    const requestBody: LoginRequestBody = req.body as LoginRequestBody;

    const user = await User.findOne({ email: requestBody.email });

    if (!user || !user.passwordHash) {
      return res.status(404).send({
        success: false,
        message: "User Not Found",
      });
    }

    const isMatch = await bcrypt.compare(
      requestBody.password,
      user.passwordHash
    );
    if (!isMatch) {
      return res.status(400).send({
        success: false,
        message: "Password is incorrect",
      });
    }
    const userInfo = await UserInfo.findOne({ userId: user._id });
    let hasUserInfo = false;
    if (userInfo) {
      hasUserInfo = true;
    }
    const token = await generateToken(user);
    res.status(200).send({
      success: true,
      token,
      scope: user.scope,
      hasUserInfo,
      userId: user._id,
    });
  } catch (error: any) {
    console.log("error in userSignupController : ", error.message);
    res.status(500).send({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const otpLoginController = async (req: Request, res: Response) => {
  try {
    const requestBody: OtpLoginRequestBody = req.body as OtpLoginRequestBody;
    if (!requestBody.phoneNumber || !requestBody.otp) {
      return res.status(400).send({
        success: false,
        message: "Please Enter Required Fields",
      });
    }

    const isOtpValid = await validateOtp(
      requestBody.phoneNumber,
      requestBody.otp
    );

    const user = await User.findOne({ phoneNumber: requestBody.phoneNumber });

    if (isOtpValid === true && user) {
      const token = await generateToken(user);
      const userInfo = await UserInfo.findOne({ userId: user._id });
      let hasUserInfo = false;
      if (userInfo) {
        hasUserInfo = true;
      }
      return res.status(200).send({
        success: true,
        token,
        scope: user.scope,
        hasUserInfo,
        userId: user._id,
      });
    } else {
      return res.status(400).send({
        success: false,
        message: "OTP Invalid Or User doesn't exists",
      });
    }
  } catch (error: any) {
    console.log(`error in otpLoginController : ${error.message}`);
    res.status(500).send({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const requestAccessController = async (req: Request, res: Response) => {
  try {
    const disabilityCertificate = req.file;
    if (disabilityCertificate === undefined) {
      return res.status(400).send({
        success: false,
        message: "certificate is not properly uploaded",
      });
    }
    const requestBody: RequestAccessRequestBody =
      req.body as RequestAccessRequestBody;
    const filePath = await uploadToS3Service(
      "istem-library-v2",
      "disability-certificates",
      disabilityCertificate
    );
    if (filePath) {
      await sendEmailForAccessRequestForLibrary(
        requestBody.userName,
        requestBody.email,
        requestBody.phoneNumber,
        requestBody.disabilityType,
        filePath
      );
    }

    res.status(200).send(filePath);
  } catch (error: any) {
    console.log("error in requestAccessController : ", error.message);
  }
};

export const loginForIvrController = async (req: Request, res: Response) => {
  try {
    const { phoneNumber, key } = req.body;
    const privilageKey = PRIVILAGE_KEY;
    if (key != privilageKey) {
      return res.status(HttpStatusCode.Forbidden).send("Invalid Key");
    }
    if (!phoneNumber || phoneNumber.length !== 10) {
      return res.status(401).send({
        success: false,
        errorCode: "invalid_number",
        message:
          "Your number is not valid,please provide 10 digit valid phone number",
      });
    }

    const user = await User.findOne({ phoneNumber: phoneNumber });
    if (!user) {
      return res.status(404).send("User Not found with this number");
    }

    const token = await generateToken(user);
    const userInfo = await UserInfo.findOne({ userId: user._id });
    let hasUserInfo = false;
    if (userInfo) {
      hasUserInfo = true;
    }
    return res.status(200).send({
      success: true,
      token,
      scope: user.scope,
      hasUserInfo,
      userId: user._id,
    });
  } catch (error: any) {
    console.log(`error in loginForIvrController : ${error.message}`);
    res.status(500).send(error.message);
  }
};

export const linkNumberWithEmailController = async (
  req: Request,
  res: Response
) => {
  try {
    const { email, password, phoneNumber } = req.body;

    if (!email || !password || !phoneNumber) {
      return res.status(HttpStatusCode.BadRequest).send({
        success: false,
        message: "Any Required Detail is empty",
      });
    }

    const user = await User.findOne({ email });

    if (!user || !user.passwordHash) {
      return res.status(404).send({
        success: false,
        message: "User Not Found",
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);

    if (!isMatch) {
      return res.status(400).send({
        success: false,
        message: "Password is incorrect",
      });
    }

    let isUserWhitelisted = user.scope == "library" ? true : false;
    const result = await checkIfNumberIsWhiteListed(phoneNumber);
    if (result) isUserWhitelisted = true;

    user.phoneNumber = phoneNumber;
    user.scope = isUserWhitelisted ? "library" : "portal";

    await user.save();
    // const token = generateToken(user);
    return res.status(HttpStatusCode.Accepted).send({
      success: true,
      message: "Phone Number linked Successfully with Email Account",
    });
  } catch (error: any) {
    console.error(`error in linkNumberWithEmailController : ${error.message}`);
    return res.status(500).send({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const ivrRegisterController = async (req: Request, res: Response) => {
  try {
    const { phoneNumber, key, userName } = req.body;
    const privilageKey = PRIVILAGE_KEY;
    if (key != privilageKey) {
      return res.status(HttpStatusCode.Forbidden).send("Invalid Key");
    }

    if (!phoneNumber || phoneNumber.length != 10) {
      return res.status(401).send({
        success: false,
        errorCode: "invalid_number",
        message:
          "Your number is not valid,please provide 10 digit valid phone number",
      });
    }

    const existingUser = await User.findOne({ phoneNumber: phoneNumber });
    if (existingUser) {
      let hasUserInfo = false;
      const userInfo = await UserInfo.findOne({ userId: existingUser._id });
      if (userInfo) {
        hasUserInfo = true;
      }
      const token = await generateToken(existingUser);
      return res.status(200).send({
        success: true,
        token,
        scope: existingUser.scope,
        hasUserInfo,
        userId: existingUser._id,
      });
    }else{
      const isUserWhitelisted = await checkIfNumberIsWhiteListed(phoneNumber);
      const user = new User({
        phoneNumber: phoneNumber,
        role: "user",
        isOrg: false,
        userName: userName,
        scope: isUserWhitelisted ? "library" : "portal",
      });
      const finalUser = await user.save();
      
      const token = await generateToken(finalUser);
      return res.status(HttpStatusCode.Created).send({
        success: true,
        token,
        scope: user.scope,
        userId: user._id,
      });
    }
   
  } catch (error: any) {
    console.log(`error in ivrRegisterController : ${error.message}`);
    return res.status(HttpStatusCode.BadGateway).send({
      success: false,
      message: "Internal Server error",
    });
  }
};

export const linkEmailOrPhoneController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const { email, phoneNumber } = req.body;
  const userId = req.user?.id;
  try {
    if (!email || !phoneNumber) {
      return res.status(HttpStatusCode.BadRequest).send({
        success: false,
        message: "Any Required Detail is empty",
      });
    } else if (email) {
      const user = await User.findOne({ _id: userId });
      if (!user) {
        return res.status(404).send({
          success: false,
          message: "User Not Found",
        });
      }
      user.email = email;
      user.save();
      return res.status(200).send({
        success: true,
        message: `User Email linked with Phone Number successfully`,
      });
    } else if (phoneNumber) {
      const user = await User.findOne({ _id: userId });
      if (!user) {
        return res.status(404).send({
          success: false,
          message: "User Not Found",
        });
      }
      user.phoneNumber = phoneNumber;
      user.save();
      return res.status(200).send({
        success: true,
        message: `User Phone Number linked with email successfully`,
      });
    }
  } catch (error: any) {
    console.error(`error in linkAccountController : ${error.message}`);
    return res.status(500).send({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const linkAccountController = async (req: Request, res: Response) => {
  try {
    const { email, phoneNumber, callback_info } = req.body; //callback info parameter (url , params)

    if (!email || !phoneNumber) {
      return res.status(HttpStatusCode.BadRequest).send({
        success: false,
        message: "Any Required Detail is empty",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User Not Found",
      });
    }

    await sendAccountLinkingEmail(email, phoneNumber, callback_info);

    return res.status(HttpStatusCode.Ok).send({
      success: true,
      message: "Email sent to user to link Account",
    });
  } catch (error: any) {
    console.error(`error in linkAccountController : ${error.message}`);
    return res.status(500).send({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const linkAccountTokenController = async (
  req: Request,
  res: Response
) => {
  try {
    if (!JWT_SECRET) throw new Error("JWT_SECRET environment variable is not set");
    const secret = JWT_SECRET;
    const { token, callback_info } = req.body;

    if (typeof token === "string") {
      const decoded = jwt.verify(token, secret);
      const { phoneNumber, email } = decoded as any;

      const isUserWhitelisted = await checkIfNumberIsWhiteListed(phoneNumber);

      const user = await User.findOne({ email: email });
      if (!user) {
        return res.status(HttpStatusCode.BadRequest).send({
          success: false,
          message: "User with this email not found",
        });
      }
      user.phoneNumber = phoneNumber;
      if (isUserWhitelisted) {
        user.scope = "library";
      }

      await user.save(); // saved user's schmea with linked Phone number

      try {
        const { callback_url, callback_params } = JSON.parse(callback_info);
        await axios.post(callback_url, callback_params);
      } catch (error: any) {
        console.log(`error in callback_info : ${error.message}`);
      }
      return res.status(200).send({
        success: true,
        message: `User Phone Number linked with email successfully`,
      });
    } else {
      return res.status(400).send("Token is not defined");
    }
  } catch (error: any) {
    console.error(`error in linkAccountTokenController : ${error.message}`);
    return res.status(500).send({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const resetPasswordController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    // Validate that the user is authenticated and the ID is available
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).send({
        success: false,
        message: "Unauthorized. User ID is required to reset the password.",
      });
    }

    const requestBody: ResetPasswordRequestBody =
      req.body as ResetPasswordRequestBody;
    const { newPassword } = requestBody;

    // Validate new password
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).send({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    // Find the user by ID
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User not found.",
      });
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update and save the user's password
    user.passwordHash = hashedPassword;
    await user.save();

    return res.status(200).send({
      success: true,
      message: "Password has been reset successfully.",
    });
  } catch (error: any) {
    console.error("Error in resetPasswordController:", error.message);
    return res.status(500).send({
      success: false,
      message: "Internal Server Error",
    });
  }
};
