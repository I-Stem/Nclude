package main

import (
	"bytes"
	"fmt"
	"io"
	"time"

	"github.com/gin-gonic/gin"
	"go.uber.org/zap"
)

// LoggerMiddleware ZapMiddleware logs each request and response in the application
func LoggerMiddleware(logger *zap.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.Request.URL.Path == "/" {
			c.Next()
			return
		}
		// measure request duration
		startTime := time.Now()

		// read request body
		requestBody, err := c.GetRawData()
		if err != nil {
			logger.Error("error reading request body", zap.Error(err))
		}

		// create new buffer and write request body to it
		requestBuffer := bytes.NewBuffer(requestBody)

		// create new io.ReadCloser using the buffer
		c.Request.Body = io.NopCloser(requestBuffer)

		// wrap the response writer to capture response body
		responseWriter := &responseLogger{body: bytes.NewBufferString(""), ResponseWriter: c.Writer}
		c.Writer = responseWriter

		// call the next middleware/handler
		c.Next()

		// measure request duration
		duration := time.Since(startTime)

		// read response body
		responseBody := responseWriter.body.Bytes()

		// redact bodies for sensitive routes to avoid logging credentials or OTPs
		logRequestBody := requestBody
		logResponseBody := responseBody
		sensitiveRoutes := map[string]bool{
			"/send-otp": true,
			"/login":    true,
		}
		if sensitiveRoutes[c.Request.URL.Path] {
			logRequestBody = []byte("[redacted]")
			logResponseBody = []byte("[redacted]")
		}

		// log request and response details
		logger.Info(fmt.Sprintf("%s %s %d %s", c.Request.Method, c.Request.URL.String(), c.Writer.Status(), duration),
			zap.ByteString("request-body", logRequestBody),
			zap.ByteString("response-body", logResponseBody))
	}
}

// responseLogger is a custom implementation of gin.ResponseWriter that captures the response body.
type responseLogger struct {
	gin.ResponseWriter
	body *bytes.Buffer
}

// Write overrides the Write method of gin.ResponseWriter to capture the response body.
func (r *responseLogger) Write(b []byte) (int, error) {
	r.body.Write(b)
	return r.ResponseWriter.Write(b)
}
