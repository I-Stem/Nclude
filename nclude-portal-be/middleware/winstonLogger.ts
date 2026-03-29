import winston from "winston";
import moment from "moment-timezone";
import LokiTransport from "winston-loki";

const { combine, printf } = winston.format;

const loggerFactory = (filename: string, methodName: string) => {
  const timezone = "Asia/Kolkata"; // IST timezone

  const timestampFormat = winston.format((info: any) => {
    info.timestamp = moment().tz(timezone).format("DD/MM/YY HH:mm:ss");
    return info;
  });

  const addLabel = winston.format((info: any) => {
    info.label = filename;
    return info;
  });

  const addMethodName = winston.format((info: any) => {
    info.methodName = methodName;
    return info;
  });

  const logFormat = printf(
    ({ level, message, label, timestamp, methodName }) => {
      return `${timestamp} ${level} [${label}   ${methodName}]: ${message}`;
    }
  );

  const {
    LOKI_APP,
    LOKI_HOST,
    LOKI_AUTH_USERNAME,
    LOKI_AUTH_PASSWORD,
    NODE_ENV,
  } = process.env;

  const logger = winston.createLogger({
    level: "info",
    format: combine(timestampFormat(), addLabel(), addMethodName(), logFormat),
    transports: [
      new winston.transports.Console(),
      new winston.transports.File({ filename: "application.log" }), // Log file
      new LokiTransport({
        host: LOKI_HOST!,
        basicAuth: `${LOKI_AUTH_USERNAME}:${LOKI_AUTH_PASSWORD}`,
        labels: {
          app: LOKI_APP,
          environment: NODE_ENV || "development",
          filename,
          method: methodName,
        },
        json: true,
        format: winston.format.json(),
        replaceTimestamp: true,
        onConnectionError: (err) =>
          console.error("Loki connection error:", err),
      }),
    ],
  });

  return logger;
};

export default loggerFactory;
