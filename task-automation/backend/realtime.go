package main

import (
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/livekit/protocol/auth"
)

func getRealtimeJoinToken(c *gin.Context) {
	username := c.Param("username")

	var REALTIME_API_KEY = os.Getenv("REALTIME_API_KEY")
	var REALTIME_API_SECRET = os.Getenv("REALTIME_API_SECRET")

	at := auth.NewAccessToken(REALTIME_API_KEY, REALTIME_API_SECRET)
	grant := &auth.VideoGrant{
		RoomJoin: true,
		Room:     uuid.New().String(),
	}
	at.AddGrant(grant).
		SetIdentity(username).
		SetValidFor(time.Hour)

	token, err := at.ToJWT()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed"})
	}

	c.JSON(http.StatusOK, gin.H{
		"token": token,
	})
}
