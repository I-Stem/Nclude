package main

import (
	"context"
	"errors"
	"fmt"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type Database struct {
	Client *mongo.Client
}

type IntegrationData struct {
    ID          primitive.ObjectID `bson:"_id,omitempty"`
    UserID      string            `bson:"user_id"`
    Provider    string            `bson:"provider"`
    AccessToken string            `bson:"access_token"`
    TokenType   string            `bson:"token_type"`
    Expiry      time.Time         `bson:"expiry"`
    Metadata    interface{}       `bson:"metadata,omitempty"`
    CreatedAt   time.Time         `bson:"created_at"`
    UpdatedAt   time.Time         `bson:"updated_at"`
}

// NewDatabase initializes and returns a Database instance
func NewDatabase(uri string) (*Database, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	client, err := mongo.Connect(ctx, options.Client().ApplyURI(uri))
	if err != nil {
		return nil, err
	}

	// Test the connection
	if err := client.Ping(ctx, nil); err != nil {
		return nil, err
	}

	return &Database{Client: client}, nil
}

// IsMobileNumberValid checks if a mobile number exists in the users collection
func (db *Database) IsMobileNumberValid(ctx context.Context, mobileNumber string) (bool, error) {
	collection := db.Client.Database("agent").Collection("users")

	// Query the collection for the mobile number
	filter := bson.M{"mobileNumber": mobileNumber}
	err := collection.FindOne(ctx, filter).Err()

	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return false, nil // Mobile number does not exist
		}
		return false, err // Query error
	}

	return true, nil // Mobile number exists
}

// IsEmailValid checks if a email exists in the users collection
func (db *Database) IsEmailValid(ctx context.Context, email string) (bool, error) {
	collection := db.Client.Database("agent").Collection("users")

	// Query the collection for the mobile number
	filter := bson.M{"email": email}
	err := collection.FindOne(ctx, filter).Err()

	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return false, nil // email does not exist
		}
		return false, err // Query error
	}

	return true, nil // email exists
}

// SaveEmail saves an email to the users collection if it doesn't already exist
func (db *Database) SaveEmail(ctx context.Context, email string) error {
	collection := db.Client.Database("agent").Collection("users")

	// Check if the email already exists
	exists, err := db.IsEmailValid(ctx, email)
	if err != nil {
		return fmt.Errorf("error checking email existence: %w", err)
	}

	if exists {
		return nil
	}

	// Insert the email into the database
	newUser := bson.M{"email": email, "created_at": time.Now()}
	_, err = collection.InsertOne(ctx, newUser)
	if err != nil {
		return fmt.Errorf("error inserting email into database: %w", err)
	}

	return nil
}

// SaveIntegration saves a new integration or updates an existing one for a specific user
func (db *Database) SaveIntegration(ctx context.Context, integration *IntegrationData) error {
    collection := db.Client.Database("agent").Collection("integrations")

    // Check if integration exists
    filter := bson.M{
        "user_id":   integration.UserID,
        "provider":  integration.Provider,
    }

    integration.UpdatedAt = time.Now()

    var existing IntegrationData
    err := collection.FindOne(ctx, filter).Decode(&existing)

    if err != nil {
        if errors.Is(err, mongo.ErrNoDocuments) {
            // Create new integration
            integration.CreatedAt = time.Now()
            _, err = collection.InsertOne(ctx, integration)
            if err != nil {
                return fmt.Errorf("error creating integration: %w", err)
            }
            return nil
        }
        return fmt.Errorf("error checking existing integration: %w", err)
    }

    // Update existing integration
    update := bson.M{
        "$set": bson.M{
            "access_token": integration.AccessToken,
            "token_type":   integration.TokenType,
            "expiry":       integration.Expiry,
            "metadata":     integration.Metadata,
            "updated_at":   integration.UpdatedAt,
        },
    }

    _, err = collection.UpdateOne(ctx, filter, update)
    if err != nil {
        return fmt.Errorf("error updating integration: %w", err)
    }

    return nil
}

func (db *Database) GetIntegrationsByUserID(ctx context.Context, userID string) ([]*IntegrationData, error) {
    collection := db.Client.Database("agent").Collection("integrations")

    filter := bson.M{"user_id": userID}
    cursor, err := collection.Find(ctx, filter)
    if err != nil {
        return nil, fmt.Errorf("error finding integrations: %w", err)
    }
    defer cursor.Close(ctx)

    var integrations []*IntegrationData
    if err := cursor.All(ctx, &integrations); err != nil {
        return nil, fmt.Errorf("error decoding integrations: %w", err)
    }

    return integrations, nil
}
