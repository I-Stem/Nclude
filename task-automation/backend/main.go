package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/sns"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/go-redis/redis/v8"
	"github.com/gorilla/websocket"
	"github.com/joho/godotenv"
	"go.uber.org/zap"
	"golang.org/x/net/context"
	"google.golang.org/api/idtoken"
)

type GetOtpRequest struct {
	MobileNumber string `json:"mobile"`
}

type LoginRequest struct {
	MobileNumber string `json:"mobile"`
	OTP          string `json:"otp"`
}

type AgentSns struct {
	UserId  string `json:"user"`
	Message string `json:"message"`
}

func main() {
	// Initialize zap logger first
	zapLogger, zapErr := zap.NewProduction()
	if zapErr != nil {
		log.Fatalf("Zap initialization failed: %v", zapErr)
	}
	defer zapLogger.Sync()

	// Use zap logger for all logging
	logger := zapLogger.Sugar()
	globalLogger = logger

	err := godotenv.Load()
	if err != nil {
		logger.Info("No .env file found, using system environment variables")
	}

	env := os.Getenv("ENV")
	if env == "" {
		env = "PROD" // Default to PROD if not set
		logger.Infof("Environment not set, defaulting to: %s", env)
	} else {
		logger.Infof("Environment: %s", env)
	}

	redisHost := os.Getenv("REDIS_HOST")
	redisPort, err := strconv.Atoi(os.Getenv("REDIS_PORT"))
	if err != nil {
		fmt.Printf("Invalid port: %v\n", err)
		return
	}

	redisPassword := os.Getenv("REDIS_PASSWORD")

	redisHostUrl := fmt.Sprintf("%s:%d", redisHost, redisPort)
	redisClient := redis.NewClient(&redis.Options{
		Addr:     redisHostUrl,
		Password: redisPassword,
		DB:       0, // use default DB
	})

	ctx := context.Background()

	err = redisClient.Set(ctx, "key", "value", 0).Err()
	if err != nil {
		logger.Errorf("Redis connection failed: %v", err)
		panic(err)
	}
	logger.Info("Redis connection successful")

	region := os.Getenv("AWS_REGION")
	if region == "" {
		region = "ap-south-1"
	}
	awsConfig, configErr := config.LoadDefaultConfig(ctx, config.WithRegion(region))
	if configErr != nil {
		logger.Errorf("Error loading aws lex config:  %v", configErr)
		return
	}
	snsClient := sns.NewFromConfig(awsConfig)

	db, err := NewDatabase(os.Getenv("DATABASE_URL"))
	if err != nil {
		logger.Fatalf("Failed to initialize MongoDB: %v", err)
	}
	logger.Info("Database connection successful")

	gin.SetMode(gin.ReleaseMode)

	router := gin.New()
	router.UseRawPath = true
	router.UnescapePathValues = false

	// Set CORS configuration
	var allowedOrigins []string
	if env == "DEV" {
		allowedOrigins = []string{"*"}
	} else {
		originsEnv := os.Getenv("ALLOWED_ORIGINS")
		if originsEnv != "" {
			for _, o := range strings.Split(originsEnv, ",") {
				if trimmed := strings.TrimSpace(o); trimmed != "" {
					allowedOrigins = append(allowedOrigins, trimmed)
				}
			}
		}
	}

	router.Use(
		cors.New(cors.Config{
			AllowOrigins:     allowedOrigins,
			AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
			AllowHeaders:     []string{"Origin", "Content-Type", "Token", "Language"},
			ExposeHeaders:    []string{"Content-Length"},
			AllowCredentials: true,
			MaxAge:           12 * time.Hour,
		}),
	)
	router.Use(func(c *gin.Context) {
		c.Set("redisClient", redisClient)
		c.Set("snsClient", snsClient)
		c.Set("db", db)
		c.Set("logger", logger)
		c.Next()
	})
	router.Use(
		gin.LoggerWithWriter(gin.DefaultWriter, "/"),
		gin.Recovery(),
		LoggerMiddleware(zapLogger),
	)

	router.GET("/", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "Hello, World!"})
	})

	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status": "healthy",
			"time":   time.Now().UTC(),
			"env":    env,
		})
	})

	router.POST("/google-login", googleLoginHandler)
	router.POST("/send-otp", getOtpHandler)
	router.POST("/login", loginHandler)
	router.GET("/ws/chat/:username", websocketHandler)
	router.GET("/voice/token/:username", getJoinToken)
	router.GET("/realtime/token/:username", getRealtimeJoinToken)

	// integrations
	router.GET("/integrations/:userId", getUserIntegrationsHandler)
	router.GET("/integrations/gmail/connect/:userId", handleGmailConnect)
	router.GET("/integrations/gmail/google/callback", handleGmailCallback)
	router.GET("/integrations/calendar/connect/:userId", handleCalendarConnect)
	router.GET("/integrations/calendar/google/callback", handleCalendarCallback)
	router.GET("/integrations/keep/connect/:userId", handleKeepConnect)
	router.GET("/integrations/keep/google/callback", handleKeepCallback)
	router.GET("/integrations/slack/connect/:userId", handleSlackConnect)
	router.GET("/integrations/slack/callback", handleSlackCallback)
	router.GET("/integrations/notion/connect/:userId", handleNotionConnect)
	router.GET("/integrations/notion/callback", handleNotionCallback)

	logger.Info("Starting server on port 8081")
	router.Run(":8081")
}

func googleLoginHandler(c *gin.Context) {
	// Parse the request body to get the token
	var req struct {
		Token string `json:"token"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	// Validate the Google token
	validator, err := idtoken.NewValidator(context.Background())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to initialize token validator"})
		return
	}

	payload, err := validator.Validate(context.Background(), req.Token, os.Getenv("GOOGLE_CLIENT_ID"))
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid Google token"})
		return
	}

	// Extract the email from the token payload
	email, ok := payload.Claims["email"].(string)
	if !ok || email == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unable to retrieve email from token"})
		return
	}

	// Check if the email exists in the database
	db := c.MustGet("db").(*Database) // Get the database instance from context
	ctx := c.Request.Context()

	// emailExists, err := db.IsEmailValid(ctx, email) // Custom function to check email
	// if err != nil {
	// 	c.JSON(http.StatusInternalServerError, gin.H{"error": "Database query failed"})
	// 	return
	// }

	// if !emailExists {
	// 	c.JSON(http.StatusBadRequest, gin.H{"error": "Email not registered"})
	// 	return
	// }

	// Save email in the database
	saveErr := db.SaveEmail(ctx, email)
	if saveErr != nil {
		log.Printf("Error saving email: %v\n", saveErr)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed"})
	} else {
		log.Println("Email saved successfully!")
	}

	// Send a success response
	c.JSON(http.StatusOK, gin.H{
		"message": "Login successful",
		"email":   email,
	})
}

func getOtpHandler(c *gin.Context) {
	var req GetOtpRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	// Check if the mobile number exists in the database
	db := c.MustGet("db").(*Database) // Get the database instance from context
	ctx := c.Request.Context()
	mobileExists, err := db.IsMobileNumberValid(ctx, req.MobileNumber)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database query failed"})
		return
	}

	if !mobileExists {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Mobile number not registered"})
		return
	}

	// Construct the request body for the external API
	apiBody := map[string]string{
		"phoneNumber": req.MobileNumber,
		"userType":    "user",
	}

	// Convert the body to JSON
	jsonBody, err := json.Marshal(apiBody)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create request body"})
		return
	}

	// Make the API call
	apiURL := os.Getenv("NCLUDE_API_BASE_URL") + "/v1/api/auth/sendOtp"
	client := &http.Client{Timeout: 10 * time.Second}
	httpReq, err := http.NewRequest("POST", apiURL, bytes.NewBuffer(jsonBody))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create request"})
		return
	}

	// Set headers
	httpReq.Header.Set("Content-Type", "application/json")

	// Perform the request
	resp, err := client.Do(httpReq)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to make API call"})
		return
	}
	defer resp.Body.Close()

	// Read the response body
	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to read response"})
		return
	}

	// Forward the response from the API
	c.JSON(resp.StatusCode, gin.H{
		"message": "OTP sent",
		"data":    json.RawMessage(respBody),
	})
}

func loginHandler(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	// Check if the mobile number exists in the database
	db := c.MustGet("db").(*Database) // Get the database instance from context
	ctx := c.Request.Context()
	mobileExists, err := db.IsMobileNumberValid(ctx, req.MobileNumber)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database query failed"})
		return
	}

	if !mobileExists {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Mobile number not registered"})
		return
	}

	// Construct the request body for the external API
	apiBody := map[string]string{
		"phoneNumber": req.MobileNumber,
		"otp":         req.OTP,
	}

	// Convert the body to JSON
	jsonBody, err := json.Marshal(apiBody)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create request body"})
		return
	}

	// Make the API call
	apiURL := os.Getenv("NCLUDE_API_BASE_URL") + "/v1/api/auth/validate"
	client := &http.Client{Timeout: 10 * time.Second}
	httpReq, err := http.NewRequest("POST", apiURL, bytes.NewBuffer(jsonBody))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create request"})
		return
	}

	// Set headers
	httpReq.Header.Set("Content-Type", "application/json")

	// Perform the request
	resp, err := client.Do(httpReq)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to make API call"})
		return
	}
	defer resp.Body.Close()

	// Read the response body
	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to read response"})
		return
	}

	// Forward the response from the API
	if resp.StatusCode == http.StatusOK {
		c.JSON(http.StatusOK, gin.H{
			"message": "Login successful!",
			"data":    json.RawMessage(respBody),
		})
	} else {
		c.JSON(resp.StatusCode, gin.H{
			"error":   "Login failed",
			"details": json.RawMessage(respBody),
		})
	}
}

var (
	globalLogger *zap.SugaredLogger
	upgrader     = websocket.Upgrader{
		ReadBufferSize:    1024,
		WriteBufferSize:   1024,
		EnableCompression: true,
		CheckOrigin: func(r *http.Request) bool {
			origin := r.Header.Get("Origin")
			if globalLogger != nil {
				globalLogger.Infof("WebSocket connection attempt from origin: %s", origin)
				globalLogger.Infof("Request method: %s, URL: %s", r.Method, r.URL.String())
			}

			// Allow all origins in development
			if os.Getenv("ENV") == "DEV" {
				if globalLogger != nil {
					globalLogger.Info("Allowing connection in DEV mode")
				}
				return true
			}

			// Allow connections from configured origins
			allowed := false
			for _, o := range strings.Split(os.Getenv("ALLOWED_ORIGINS"), ",") {
				if strings.TrimSpace(o) == origin {
					allowed = true
					break
				}
			}

			if globalLogger != nil {
				globalLogger.Infof("Origin check result: %t for origin: %s", allowed, origin)
			}
			return allowed
		},
	}

	clientsMutex sync.Mutex
	clients      = make(map[string]*websocket.Conn)
)

const (
	pongWait   = 60 * time.Second
	pingPeriod = (pongWait * 9) / 10
)

func websocketHandler(c *gin.Context) {
	username := c.Param("username")
	logger := c.MustGet("logger").(*zap.SugaredLogger)
	logger.Infof("WebSocket connection attempt for user: %s", username)
	logger.Infof("Request headers: %v", c.Request.Header)

	// Check if the email exists in the database
	// db := c.MustGet("db").(*Database) // Get the database instance from context
	// ctxt := c.Request.Context()

	// emailExists, err := db.IsEmailValid(ctxt, username)
	// if err != nil {
	// 	c.JSON(http.StatusInternalServerError, gin.H{"error": "Database query failed"})
	// 	return
	// }

	// if !emailExists {
	// 	c.JSON(http.StatusBadRequest, gin.H{"error": "Email not registered"})
	// 	return
	// }

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		logger.Errorf("Failed to upgrade to websocket: %v", err)
		logger.Errorf("Request details - Method: %s, URL: %s, Headers: %v", c.Request.Method, c.Request.URL, c.Request.Header)
		return
	}
	defer conn.Close()

	addClient(username, conn)
	defer removeClient(username)

	logger.Infof("User %s connected successfully", username)

	conn.SetReadDeadline(time.Now().Add(pongWait))
	conn.SetPongHandler(func(string) error {
		conn.SetReadDeadline(time.Now().Add(pongWait))
		return nil
	})

	ctx := context.Background()

	client, exists := c.Get("redisClient")
	if !exists {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Redis client not found"})
		return
	}

	redisClient, ok := client.(*redis.Client)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid Redis client"})
		return
	}

	// var snsClient *sns.Client
	// if os.Getenv("ENV") == "PROD" {
	// 	s, exists := c.Get("snsClient")
	// 	if !exists {
	// 		c.JSON(http.StatusInternalServerError, gin.H{"error": "sns client not found"})
	// 		return
	// 	}

	// 	snsClient, ok = s.(*sns.Client)
	// 	if !ok {
	// 		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid Redis client"})
	// 		return
	// 	}
	// }

	var wg sync.WaitGroup
	wg.Add(3)

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	isFirstMessage := true
	channelName := fmt.Sprintf("%s-agent-out", username)
	logger.Infof("Subscribing to Redis channel: %s", channelName)
	pubsub := redisClient.Subscribe(ctx, channelName)
	defer pubsub.Close()

	// Wait for subscription to be ready
	_, err = pubsub.Receive(ctx)
	if err != nil {
		logger.Errorf("Failed to subscribe to Redis channel %s: %v", channelName, err)
		return
	}
	logger.Infof("Successfully subscribed to Redis channel: %s", channelName)

	go func() {
		defer wg.Done()

		ticker := time.NewTicker(pingPeriod)
		defer ticker.Stop()

		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				conn.SetWriteDeadline(time.Now().Add(pongWait))
				err := conn.WriteMessage(websocket.PingMessage, nil)
				if err != nil {
					logger.Errorf("Ping failed for user %s: %v", username, err)
					redisClient.Publish(ctx, fmt.Sprintf("%s-agent-in", username), "STOP")
					cancel()
					return
				}
			}
		}
	}()

	go func() {
		defer wg.Done()
		for {
			select {
			case <-ctx.Done():
				return
			default:
				_, message, err := conn.ReadMessage()
				if err != nil {
					logger.Errorf("Client %s disconnected: %v", username, err)
					redisClient.Publish(ctx, fmt.Sprintf("%s-agent-in", username), "STOP")
					cancel()
					conn.Close()
					return
				}

				var msgData map[string]interface{}
				if err := json.Unmarshal(message, &msgData); err != nil {
					logger.Error("Error unmarshalling JSON:", err)
					continue
				}

				logger.Infof("Received message from %s: %s", username, msgData["text"])

				if isFirstMessage {
					isFirstMessage = false
					sendWebSocketMessage(conn, "Please wait while your message is processed ...")
					sendStatusMessage(conn, "processing")

					if os.Getenv("ENV") == "PROD" {
						snsPayload, marshalErr := json.Marshal(AgentSns{
							UserId:  username,
							Message: msgData["text"].(string),
						})
						if marshalErr != nil {
							logger.Errorf("marshal error: %v", marshalErr)
							return
						}

						// _, snsErr := snsClient.Publish(ctx, &sns.PublishInput{
						// 	Message:  aws.String(string(snsPayload)),
						// 	TopicArn: aws.String(os.Getenv("AGENT_SNS")),
						// })
						// if snsErr != nil {
						// 	logger.Errorf("sns error: %v", snsErr)
						// 	return
						// }
						body := map[string]interface{}{
							"Records": []map[string]interface{}{
								{
									"Sns": map[string]string{
										"Message": string(snsPayload),
									},
								},
							},
						}
						b, _ := json.Marshal(body)
						agentUrl := os.Getenv("AGENT_URL")
						resp, err := http.Post(agentUrl, "application/json", bytes.NewReader(b))
						if err != nil {
							logger.Errorf("sns error: %v", err)
							return
						}
						defer resp.Body.Close()
						fmt.Println("status:", resp.Status)
					}
				} else {
					if msgData["type"] == "naukri-cookies" ||
						msgData["type"] == "linkedin-cookies" ||
						msgData["type"] == "swiggy-cookies" ||
						msgData["type"] == "uber-cookies" ||
						msgData["type"] == "1mg-cookies" {
						cookiesJSON, err := json.Marshal(msgData["text"])
						if err != nil {
							logger.Errorf("Error serializing cookies: %v", err)
							return
						}
						redisClient.Publish(ctx, fmt.Sprintf("%s-agent-in", username), fmt.Sprintf("%s=%s", msgData["type"], cookiesJSON))
					} else {
						redisClient.Publish(ctx, fmt.Sprintf("%s-agent-in", username), msgData["text"])
						sendWebSocketMessage(conn, "Please wait while your message is processed ...")
					}
					sendStatusMessage(conn, "processing")
				}
			}
		}
	}()

	go func() {
		defer wg.Done()
		for {
			select {
			case <-ctx.Done():
				return
			case redisMessage, ok := <-pubsub.Channel():
				if !ok {
					logger.Errorf("Redis channel closed for user %s", username)
					redisClient.Publish(ctx, fmt.Sprintf("%s-agent-in", username), "STOP")
					cancel()
					return
				}

				const base64Prefix = "data:image/png;base64,"
				if len(redisMessage.Payload) > len(base64Prefix) && redisMessage.Payload[:len(base64Prefix)] == base64Prefix {
					logger.Infof("Received image message for %s from agent", username)
				} else {
					logger.Infof("Received message for %s from agent: %s", username, redisMessage.Payload)
				}

				switch redisMessage.Payload {
				case "TOOL_USE":
					sendStatusMessage(conn, "processing")
				case "END_TURN":
					sendStatusMessage(conn, "ready")
					sendWebSocketMessage(conn, "Waiting for your reply...")
				case "DONE":
					sendStatusMessage(conn, "ready")
					isFirstMessage = true
				default:
					sendWebSocketMessage(conn, redisMessage.Payload)
				}
			}
		}
	}()

	wg.Wait()
}

func addClient(clientID string, conn *websocket.Conn) {
	clientsMutex.Lock()
	defer clientsMutex.Unlock()
	clients[clientID] = conn
}

func removeClient(clientID string) {
	if globalLogger != nil {
		globalLogger.Infof("Client %s disconnected", clientID)
	}
	clientsMutex.Lock()
	defer clientsMutex.Unlock()
	delete(clients, clientID)
}

func sendWebSocketMessage(conn *websocket.Conn, content string) {
	const base64Prefix = "data:image/png;base64,"

	var messageType string
	if len(content) > len(base64Prefix) && content[:len(base64Prefix)] == base64Prefix {
		messageType = "image"
	} else {
		if content == "get-naukri-cookies" ||
			content == "get-linkedin-cookies" ||
			content == "get-swiggy-cookies" ||
			content == "get-uber-cookies" ||
			content == "get-1mg-cookies" {
			messageType = "cookie-action"
		} else {
			messageType = "message"
		}
	}

	message := map[string]string{
		"type":    messageType,
		"content": content,
	}
	if err := conn.WriteJSON(message); err != nil {
		if globalLogger != nil {
			globalLogger.Errorf("Error sending websocket message: %v", err)
		}
	} else {
		if globalLogger != nil {
			globalLogger.Infof("WebSocket message sent successfully: %s", messageType)
		}
	}
}

func sendStatusMessage(conn *websocket.Conn, status string) {
	message := map[string]string{
		"type":   "status",
		"status": status,
	}
	if err := conn.WriteJSON(message); err != nil {
		if globalLogger != nil {
			globalLogger.Errorf("Error sending status message: %v", err)
		}
	} else {
		if globalLogger != nil {
			globalLogger.Infof("Status message sent successfully: %s", status)
		}
	}
}

func getUserIntegrationsHandler(c *gin.Context) {
	userID := c.Param("userId")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID is required"})
		return
	}

	db := c.MustGet("db").(*Database)
	integrations, err := db.GetIntegrationsByUserID(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch integrations"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"integrations": integrations,
	})
}
