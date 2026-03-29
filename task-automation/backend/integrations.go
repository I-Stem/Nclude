package main

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"github.com/slack-go/slack"
	"golang.org/x/oauth2"
	"golang.org/x/oauth2/google"
	"google.golang.org/api/calendar/v3"
	"google.golang.org/api/gmail/v1"
	"google.golang.org/api/keep/v1"
)

type Integration struct {
	Provider    string        `json:"provider"`
	UserID      string        `json:"user_id"`
	Metadata    *oauth2.Token `json:"metadata"`
	AccessToken        string                 `json:"access_token"`
	TokenType          string                 `json:"token_type"`
	Expiry             time.Time              `json:"expiry"`
}

type NotionWorkspaceResponse struct {
    BotID         string `json:"bot_id"`
    WorkspaceIcon string `json:"workspace_icon"`
    WorkspaceName string `json:"workspace_name"`
    WorkspaceID   string `json:"workspace_id"`
    Owner         struct {
        Type string `json:"type"`
        User struct {
            ID string `json:"id"`
        } `json:"user"`
    } `json:"owner"`
}

var (
	// OAuth2 configs
	googleOauthConfig   *oauth2.Config
	calendarOauthConfig *oauth2.Config
	keepOauthConfig     *oauth2.Config
	slackOauthConfig    *oauth2.Config
	notionOauthConfig 	*oauth2.Config

	// Random string for OAuth2 state
	oauthStateString = os.Getenv("OAUTH_STATE_STRING")

	// Frontend URL
	FRONTEND_URL string
)

func init() {
	err := godotenv.Load()
	if err != nil {
		fmt.Println("Error loading .env file")
	}

    googleOauthConfig = &oauth2.Config{
        ClientID:     os.Getenv("GOOGLE_CLIENT_ID"),
        ClientSecret: os.Getenv("GOOGLE_CLIENT_SECRET"),
        RedirectURL:  os.Getenv("GMAIL_REDIRECT_URL"),
        Scopes: []string{
            gmail.GmailReadonlyScope,
			gmail.GmailSendScope,           // Add send scope
            gmail.GmailModifyScope,         // Add modify scope for threads
            gmail.GmailComposeScope,        // Add compose scope
            "https://www.googleapis.com/auth/userinfo.email",
        },
        Endpoint: google.Endpoint,
    }

	calendarOauthConfig = &oauth2.Config{
		ClientID:     os.Getenv("GOOGLE_CLIENT_ID"),
        ClientSecret: os.Getenv("GOOGLE_CLIENT_SECRET"),
        RedirectURL:  os.Getenv("GOOGLE_CALENDAR_REDIRECT_URL"),
        Scopes: []string{
			calendar.CalendarReadonlyScope,
			calendar.CalendarEventsScope,           // Add events scope
			calendar.CalendarScope,                 // Full access to calendars
			"https://www.googleapis.com/auth/calendar.events",  // Specific events scope
			"https://www.googleapis.com/auth/calendar",         // Full calendar access
			"https://www.googleapis.com/auth/userinfo.email",
        },
        Endpoint: google.Endpoint,
    }

	slackOauthConfig = &oauth2.Config{
        ClientID:     os.Getenv("SLACK_CLIENT_ID"),
        ClientSecret: os.Getenv("SLACK_CLIENT_SECRET"),
        RedirectURL:  os.Getenv("SLACK_REDIRECT_URL"),
        Scopes: []string{
            "channels:read",
            "calls:read",
            "team:read",
            "users:read",
            "users.profile:read",
			"groups:read",
			"chat:write:bot",
			"chat:write:user",
			"channels:history","groups:history","mpim:history","im:history", "im:write", "im:read","mpim:read",
			"channels:write","mpim:write",
        },
        Endpoint: oauth2.Endpoint{
            AuthURL:  "https://slack.com/oauth/authorize",
            TokenURL: "https://slack.com/api/oauth.access",
        },
    }

	keepOauthConfig = &oauth2.Config{
		ClientID:     os.Getenv("GOOGLE_CLIENT_ID"),
		ClientSecret: os.Getenv("GOOGLE_CLIENT_SECRET"),
		RedirectURL:  os.Getenv("GOOGLE_KEEP_REDIRECT_URL"),
		Scopes: []string{
			// keep.KeepReadonlyScope,
			// keep.KeepScope,
            "https://www.googleapis.com/auth/keep",
            "https://www.googleapis.com/auth/keep.readonly",
            "https://www.googleapis.com/auth/userinfo.email",
		},
		Endpoint: google.Endpoint,
	}

	notionOauthConfig = &oauth2.Config{
		ClientID:     os.Getenv("NOTION_CLIENT_ID"),
		ClientSecret: os.Getenv("NOTION_CLIENT_SECRET"),
		RedirectURL:  os.Getenv("NOTION_REDIRECT_URL"),
		Scopes: []string{
			"basic",
			"page:read",
			"page:write",
			"block:read",
			"block:write",
			"space:read",
		},
		Endpoint: oauth2.Endpoint{
			AuthURL:  "https://api.notion.com/v1/oauth/authorize",
			TokenURL: "https://api.notion.com/v1/oauth/token",
		},
	}


	FRONTEND_URL = os.Getenv("FRONTEND_URL")
}

// notion
func handleNotionConnect(c *gin.Context) {
    userID := c.Param("userId")
    if userID == "" {
        c.JSON(http.StatusBadRequest, gin.H{"error": "user ID is required"})
        return
    }

    state := fmt.Sprintf("%s:%s", oauthStateString, userID)
    authURL := notionOauthConfig.AuthCodeURL(
        state,
        oauth2.SetAuthURLParam("owner", "user"),
		oauth2.SetAuthURLParam("approval_prompt", "force"),
		oauth2.AccessTypeOffline,
    )
    c.Redirect(http.StatusTemporaryRedirect, authURL)
}


func handleNotionCallback(c *gin.Context) {
    // Validate state
    state := c.Query("state")
    stateParts := strings.Split(state, ":")
    if len(stateParts) != 2 || stateParts[0] != oauthStateString {
        c.JSON(http.StatusBadRequest, gin.H{"error": "invalid oauth state"})
        return
    }

    userId := stateParts[1]

    // Handle error response
    if errMsg := c.Query("error"); errMsg != "" {
        redirectURL := fmt.Sprintf("%s?status=error&message=%s&provider=notion",
            FRONTEND_URL,
            url.QueryEscape(errMsg))
        c.Redirect(http.StatusTemporaryRedirect, redirectURL)
        return
    }

	// Exchange code for token with proper headers and body
	code := c.Query("code")

	// Create Basic auth header
	auth := base64.StdEncoding.EncodeToString([]byte(
		notionOauthConfig.ClientID + ":" + notionOauthConfig.ClientSecret))

	client := &http.Client{}
	data := map[string]interface{}{
		"grant_type": "authorization_code",
		"code": code,
		"redirect_uri": notionOauthConfig.RedirectURL,
	}

	jsonData, err := json.Marshal(data)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to marshal request"})
		return
	}

	req, err := http.NewRequest("POST", "https://api.notion.com/v1/oauth/token", bytes.NewBuffer(jsonData))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create request"})
		return
	}

	req.Header.Set("Authorization", "Basic "+auth)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Notion-Version", "2022-06-28")

	resp, err := client.Do(req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Token exchange failed"})
		return
	}
	defer resp.Body.Close()

	var tokenResp struct {
		AccessToken string `json:"access_token"`
		BotId      string `json:"bot_id"`
		WorkspaceId string `json:"workspace_id"`
		WorkspaceName string `json:"workspace_name"`
		WorkspaceIcon string `json:"workspace_icon"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&tokenResp); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to parse token response"})
		return
	}

	// Create integration object
	integration := &IntegrationData{
		Provider: "notion",
		UserID:   userId,
		Metadata: map[string]interface{}{
			"token":     tokenResp,
		},
		AccessToken: tokenResp.AccessToken,
		TokenType:   "Bearer",
		Expiry:      time.Now().Add(time.Hour * 24 * 30),
	}

		// Save to database
		db := c.MustGet("db").(*Database)
		if err := db.SaveIntegration(c.Request.Context(), integration); err != nil {
			redirectURL := fmt.Sprintf("%s?status=error&message=%s&provider=notion",
				FRONTEND_URL,
				url.QueryEscape("Failed to save integration"))
			c.Redirect(http.StatusTemporaryRedirect, redirectURL)
			return
		}

		// Redirect with success
		redirectURL := fmt.Sprintf("%s?status=success&provider=notion&workspace=%s",
			FRONTEND_URL,
			url.QueryEscape(tokenResp.WorkspaceName))
		c.Redirect(http.StatusTemporaryRedirect, redirectURL)
}

// gmail
func handleGmailConnect(c *gin.Context) {
	userID := c.Param("userId")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID is required"})
		return
	}

	// Combine state and userID
	stateWithUser := fmt.Sprintf("%s:%s", oauthStateString, userID)

	url := googleOauthConfig.AuthCodeURL(stateWithUser,
		oauth2.SetAuthURLParam("approval_prompt", "force"),
		oauth2.AccessTypeOffline)
	c.Redirect(http.StatusTemporaryRedirect, url)
}

func handleGmailCallback(c *gin.Context) {
	// Get state and extract userID
	state := c.Query("state")
	stateParts := strings.Split(state, ":")
	if len(stateParts) != 2 || stateParts[0] != oauthStateString {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid oauth state"})
		return
	}

	userId := stateParts[1]
	if userId == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID not found"})
		return
	}

	// Exchange auth code for token
	code := c.Query("code")
	token, err := googleOauthConfig.Exchange(c.Request.Context(), code)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "code exchange failed"})
		return
	}

	// Create Gmail service
	gmailService, err := gmail.New(oauth2.NewClient(c.Request.Context(), googleOauthConfig.TokenSource(c.Request.Context(), token)))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create gmail client"})
		return
	}

	// Get user info
	userInfo, err := gmailService.Users.GetProfile("me").Do()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get user info"})
		return
	}

	// Create integration object
	integration := &IntegrationData{
		Provider: "gmail",
		UserID:   userId,
		Metadata: map[string]interface{}{
			"token":     token,
			"user_info": userInfo,
		},
		AccessToken: token.AccessToken,
		TokenType:   token.TokenType,
		Expiry:      token.Expiry,
	}

	// Save integration
	db := c.MustGet("db").(*Database)
	if err := db.SaveIntegration(c.Request.Context(), integration); err != nil {
		redirectURL := fmt.Sprintf("%s?status=error&message=%s&provider=%s",
			FRONTEND_URL,
			url.QueryEscape("Failed to save integration"),
			"gmail")
		c.Redirect(http.StatusTemporaryRedirect, redirectURL)
		return
	}

	// Redirect to frontend with success
	redirectURL := fmt.Sprintf("%s?status=success&provider=%s",
		FRONTEND_URL,
		"gmail")
	c.Redirect(http.StatusTemporaryRedirect, redirectURL)
}

// google calendar
func handleCalendarConnect(c *gin.Context) {
	userID := c.Param("userId")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID is required"})
		return
	}

	stateWithUser := fmt.Sprintf("%s:%s", oauthStateString, userID)
	url := calendarOauthConfig.AuthCodeURL(stateWithUser,
		oauth2.SetAuthURLParam("approval_prompt", "force"),
		oauth2.AccessTypeOffline)
	c.Redirect(http.StatusTemporaryRedirect, url)
}

func handleCalendarCallback(c *gin.Context) {
	// Get state and extract userID
	state := c.Query("state")
	stateParts := strings.Split(state, ":")
	if len(stateParts) != 2 || stateParts[0] != oauthStateString {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid oauth state"})
		return
	}

	userId := stateParts[1]
	if userId == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID not found"})
		return
	}

	// Exchange auth code for token
	code := c.Query("code")
	token, err := calendarOauthConfig.Exchange(c.Request.Context(), code)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "code exchange failed"})
		return
	}

	// Create Calendar service
	calendarService, err := calendar.New(oauth2.NewClient(c.Request.Context(), calendarOauthConfig.TokenSource(c.Request.Context(), token)))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create calendar client"})
		return
	}

	// Get calendar list
	calendarList, err := calendarService.CalendarList.List().Do()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get calendar list", "err": err})
		return
	}

	// fetch userInfo of calendar owner
	userInfo, err := calendarService.CalendarList.Get("primary").Do()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get user info"})
		return
	}

	integration := &IntegrationData{
		Provider: "google_calendar",
		UserID:   userId,
		Metadata: map[string]interface{}{
			"token":         token,
			"calendar_list": calendarList,
			"user_info":     userInfo,
		},
		AccessToken: token.AccessToken,
		TokenType:   token.TokenType,
		Expiry:      token.Expiry,
	}

	// Save integration
	db := c.MustGet("db").(*Database)
	if err := db.SaveIntegration(c.Request.Context(), integration); err != nil {
		redirectURL := fmt.Sprintf("%s?status=error&message=%s&provider=%s",
			FRONTEND_URL,
			url.QueryEscape("Failed to save integration"),
			"google_calendar")
		c.Redirect(http.StatusTemporaryRedirect, redirectURL)
		return
	}

	// Redirect to frontend with success
	redirectURL := fmt.Sprintf("%s?status=success&provider=%s",
		FRONTEND_URL,
		"google_calendar")
	c.Redirect(http.StatusTemporaryRedirect, redirectURL)
}

// google keep
func handleKeepConnect(c *gin.Context) {
	userID := c.Param("userId")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID is required"})
		return
	}

	stateWithUser := fmt.Sprintf("%s:%s", oauthStateString, userID)
	url := keepOauthConfig.AuthCodeURL(stateWithUser,
		oauth2.SetAuthURLParam("approval_prompt", "force"),
		oauth2.AccessTypeOffline)
	c.Redirect(http.StatusTemporaryRedirect, url)
}

func handleKeepCallback(c *gin.Context) {
	// Get state and extract userID
	state := c.Query("state")
	stateParts := strings.Split(state, ":")
	if len(stateParts) != 2 || stateParts[0] != oauthStateString {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid oauth state"})
		return
	}

	userId := stateParts[1]
	if userId == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID not found"})
		return
	}

	// Exchange auth code for token
	code := c.Query("code")
	token, err := keepOauthConfig.Exchange(c.Request.Context(), code)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "code exchange failed"})
		return
	}

	// Create Keep service
	keepService, err := keep.New(oauth2.NewClient(c.Request.Context(), keepOauthConfig.TokenSource(c.Request.Context(), token)))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create keep client"})
		return
	}

	// Get keep list
	keepList, err := keepService.Notes.List().Do()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get keep list", "err": err})
		return
	}

	integration := &IntegrationData{
		Provider: "google_keep",
		UserID:   userId,
		Metadata: map[string]interface{}{
			"token":     token,
			"keep_list": keepList,
		},
		AccessToken: token.AccessToken,
		TokenType:   token.TokenType,
		Expiry:      token.Expiry,
	}

	// Save integration
	db := c.MustGet("db").(*Database)
	if err := db.SaveIntegration(c.Request.Context(), integration); err != nil {
		redirectURL := fmt.Sprintf("%s?status=error&message=%s&provider=%s",
			FRONTEND_URL,
			url.QueryEscape("Failed to save integration"),
			"google_keep")
		c.Redirect(http.StatusTemporaryRedirect, redirectURL)
		return
	}

	// Redirect to frontend with success
	redirectURL := fmt.Sprintf("%s?status=success&provider=%s",
		FRONTEND_URL,
		"google_keep")
	c.Redirect(http.StatusTemporaryRedirect, redirectURL)
}

// slack
func handleSlackConnect(c *gin.Context) {
	userID := c.Param("userId")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID is required"})
		return
	}



    stateWithUser := fmt.Sprintf("%s:%s", oauthStateString, userID)
    url := slackOauthConfig.AuthCodeURL(stateWithUser,  oauth2.SetAuthURLParam("approval_prompt", "force"),
	oauth2.AccessTypeOffline)
    c.Redirect(http.StatusTemporaryRedirect, url)
}

func handleSlackCallback(c *gin.Context) {
	state := c.Query("state")
	stateParts := strings.Split(state, ":")
	if len(stateParts) != 2 || stateParts[0] != oauthStateString {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid oauth state"})
		return
	}

	userId := stateParts[1]
	if userId == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID not found"})
		return
	}
	// Exchange code for token
	code := c.Query("code")
	token, err := slackOauthConfig.Exchange(c.Request.Context(), code)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "code exchange failed"})
		return
	}

	// Initialize Slack client
	api := slack.New(token.AccessToken)

	// Get workspace info
	team, err := api.GetTeamInfo()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get team info"})
		return
	}

	// Get user info
	authTest, err := api.AuthTest()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get user info"})
		return
	}

	// Create and save integration
	integration := &IntegrationData{
		Provider: "slack",
		UserID:   userId,
		Metadata: map[string]interface{}{
			"team_id":   team.ID,
			"team_name": team.Name,
			"user_name": authTest.User,
			"auth_test": authTest,

			"token": token,
        },
        AccessToken: token.AccessToken,
        TokenType:   token.TokenType,
        Expiry:     token.Expiry,
    }

	// Save integration
	db := c.MustGet("db").(*Database)
	if err := db.SaveIntegration(c.Request.Context(), integration); err != nil {
		redirectURL := fmt.Sprintf("%s?status=error&message=%s&provider=%s",
			FRONTEND_URL,
			url.QueryEscape("Failed to save integration"),
			"slack")
		c.Redirect(http.StatusTemporaryRedirect, redirectURL)
		return
	}

	// Redirect to frontend with success
	redirectURL := fmt.Sprintf("%s?status=success&provider=%s&workspace=%s",
		FRONTEND_URL,
		"slack",
		url.QueryEscape(team.Name))
	c.Redirect(http.StatusTemporaryRedirect, redirectURL)
}
