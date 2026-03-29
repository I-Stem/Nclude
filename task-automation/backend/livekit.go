package main

import (
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/livekit/protocol/auth"
)

func getJoinToken(c *gin.Context) {
	username := c.Param("username")

	var API_KEY = os.Getenv("LIVEKIT_API_KEY")
	var API_SECRET = os.Getenv("LIVEKIT_API_SECRET")

	at := auth.NewAccessToken(API_KEY, API_SECRET)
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
