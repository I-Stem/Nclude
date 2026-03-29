import dotenv from "dotenv";
dotenv.config();
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import authRouter from "./routes/authRoutes";
import { connectdb } from "./config/db";
import userRouter from "./routes/userRoutes";
import orgRouter from "./routes/orgRoutes";
import bookRouter from "./routes/bookRoutes";
import swaggerUi from "swagger-ui-express";
import swaggerJsdoc from "swagger-jsdoc";
import accessibilityRouter from "./routes/accessibilityRoutes";
import infoAccessRouter from "./routes/infoAccessRoutes";
import ivrRouter from "./routes/ivrRoutes";
("./utils/jobUtils");
import jobRouter from "./routes/jobRoutes";
import http from "http";
import { Server } from "socket.io";
import whitelistingRouter from "./routes/whitelistingRoutes";
import { callCDSService } from "./services/CDSService";
import newsRouter from "./routes/newsRoutes";
import cron from "node-cron";
import { extractJobUrls } from "./services/jobService";
import notificationRouter from "./routes/notificationRoutes";
import { getFrontendSecret } from "./services/awsService";
import prometheus from "prom-client";
import { processInfoBotMessage, processJobCoachMessage } from "./controller/infoAccessControllers";
import { socketMap } from "./services/eventService";

export interface SocketRequest extends Request {
  io?: Server;
}

// Function to initialize everything
async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });
  const port = process.env.PORT || 5000;
  const baseUrl = process.env.BASE_URL;

  await getFrontendSecret();
  app.use(express.json());
  // Middleware to parse URL-encoded bodies
  app.use(express.urlencoded({ extended: true }));

  // Middleware for CORS
  app.use(cors({ origin: "*" }));

  // Create a Registry to store metrics
  const register = new prometheus.Registry();

  // Add default metrics (CPU, memory, etc.)
  prometheus.collectDefaultMetrics({ register });

  // Custom metrics
  const httpRequestDurationMicroseconds = new prometheus.Histogram({
    name: "http_request_duration_ms",
    help: "Duration of HTTP requests in ms",
    labelNames: ["method", "route", "status_code"],
    buckets: [1, 5, 15, 50, 100, 200, 500, 1000, 2000, 5000],
  });

  const apiRequestsTotal = new prometheus.Counter({
    name: "api_requests_total",
    help: "Total number of API requests",
    labelNames: ["method", "route", "status_code"],
  });

  // Register custom metrics
  register.registerMetric(httpRequestDurationMicroseconds);
  register.registerMetric(apiRequestsTotal);

  // Middleware to collect metrics
  app.use((req, res, next) => {
    const start = Date.now();
    const route = req.path;
    const method = req.method;

    res.on("finish", () => {
      const duration = Date.now() - start;
      const statusCode = res.statusCode.toString();

      // Record request duration
      httpRequestDurationMicroseconds
        .labels(method, route, statusCode)
        .observe(duration);

      // Increment request counter
      apiRequestsTotal.labels(method, route, statusCode).inc();
    });

    next();
  });

  // Metrics endpoint for Prometheus to scrape
  app.get("/metrics", async (req, res) => {
    res.set("Content-Type", register.contentType);
    const metrics = await register.metrics();
    res.send(metrics);
  });

  connectdb();

  const basePath = process.env.BASE_PATH || "";
  const swaggerApiRoute =
    basePath === "" ? "./routes/**/*.ts" : "./routes/**/*.js";

  // Swagger Config
  const swaggerOptions = {
    definition: {
      openapi: "3.0.0",
      info: {
        title: "API Documentation",
        version: "1.0.0",
        description: "Documentation for I-Stem Library API's",
      },
      servers: [
        {
          url: `${basePath}`, // Use the base path from environment variable
          description: "Base server",
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
    apis: [swaggerApiRoute], // Path to the API routes
  };

  const swaggerSpec = swaggerJsdoc(swaggerOptions);
  // console.log("swagger spec",swaggerSpec);
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // Initialize the cron job to run every 6 hour
  // MOVED TO crontab
  /*
cron.schedule('0 23,6,8,17 * * *', async () => {
  console.log('Fetching latest news and storing in database...');
  await fetchAndStoreNews();
  await fetchAndStoreNews('hin');
});

cron.schedule('0 6 * * *', async () => {
  console.log('Fetching latest government jobs and storing in database...');
  await updateGovtJobsInDb();
});
*/

  // Schedule the cron job to run once a day at 1:00 AM
  cron.schedule(
    "0 1 * * *",
    async () => {
      console.log("Running daily job to extract job URLs...");
      try {
        await extractJobUrls();
        console.log("Job extraction completed successfully.");
      } catch (error) {
        console.error("Error during job extraction:", error);
      }
    },
    {
      timezone: "UTC", // Adjust to your preferred timezone if needed
    }
  );

  // updateJobsInDb('https://www.google.com/about/careers/applications/jobs/results/86510060779250374-knowledge-manager-content-operations-digital-transformation');
  // extractJobUrls();

  app.use(callCDSService);

  app.use(`/api/auth`, authRouter);
  app.use(`/api/user`, userRouter);
  app.use(`/api/org`, orgRouter);
  app.use(`/api/book`, bookRouter);
  app.use(`/api/accessibility`, accessibilityRouter);
  app.use(`/api/infoAccess`, infoAccessRouter);
  app.use(`/api/ivr`, ivrRouter);
  app.use(`/api/jobs`, jobRouter);
  app.use(`/api/news`, newsRouter);
  app.use(`/api/notification`, notificationRouter);

  // Debug route to check if Swagger spec is generated correctly
  app.get("/swagger.json", (req: Request, res: Response) => {
    res.json(swaggerSpec);
  });

  app.get("/", (req: Request, res: Response) => {
    res.send("Hello, World!");
  });

  io.on("connection", (socket) => {
    console.log("a user connected");

    // Listen for an event from the frontend to listen to a specific user ID
    socket.on("listenToUserId", (userId) => {
      console.log(`Listening for user ID: ${userId}`);
      io.emit("userIdEvent", userId);
      // Emit an event with the user ID (single or list)
    });

    socket.on("sendJobCoachBotMessage", async (data) => {
      const { userId, message } = data;
  
      socketMap.set(userId, socket.id);

      // Send acknowledgment to the frontend
      socket.emit("messageAck", { userId, status: "Received" });
  
      // Simulate async API request (third-party API)
      try {
        const response = await processJobCoachMessage(userId,message,userId, `${baseUrl}/v1/api/infoAccess/processChatBotResponse`);
      } catch (error) {
        console.error("Error fetching response:", error);
        socket.emit("receiveMessage", { userId, message: "Error processing request." });
      }
    });

    socket.on("sendInfoBotMessage", async (data) => {
      const { userId, message } = data;
  
      socketMap.set(userId, socket.id);

      // Send acknowledgment to the frontend
      socket.emit("messageAck", { userId, status: "Received" });
  
      // Simulate async API request (third-party API)
      try {
        const response = await processInfoBotMessage(userId,message,userId, `${baseUrl}/v1/api/infoAccess/processChatBotResponse` ,false);
      } catch (error) {
        console.error("Error fetching response:", error);
        socket.emit("receiveMessage", { userId, message: "Error processing request." });
      }
    });

    socket.on("disconnect", () => {
      console.log("user disconnected");
    });
  });

  app.use((req: SocketRequest, res: Response, next: NextFunction) => {
    req.io = io;
    next();
  });

  app.use(`/api/whitelisting`, whitelistingRouter);

  app.post("/api/infoAccess/processChatBotResponse", (
    req: Request,
    res: Response
  ) => {
    const { messageFrom, result } = req.body;
  
    try { 
      const socketId = socketMap.get(messageFrom);
      if (socketId) {
        io.to(socketId).emit("receiveMessage", { messageFrom, message: result });
        socketMap.delete(messageFrom); // Remove user entry after response
      }
      
      return res.status(200).send('OK');
    } catch (error: any) {
      return {
        status: 500,
        response: error.message
      };
    }
  })

  const data = {
    userId: "akghakhdg124124",
    application: "istem-lib",
    serviceName: "Testing",
  };

  const environment = process.argv[2] || "prod";

  server.listen(port, async () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log(`Running in ${environment} mode`);
  });
}

// Start the server
startServer().catch((err) => {
  console.error("Error starting the server:", err);
});
