import React, { Dispatch, ReactNode, SetStateAction, createContext, useContext, useEffect, useState } from 'react';
import { makeAuthenticatedGet } from '../../utils/fetchUtils';
import { GET_SECRETS } from '../../utils/constants';


// Define the structure of the secret object (key-value pairs)
interface SecretObject {
    [key: string]: string | number | boolean;  // You can adjust this based on the types of values you expect in the object
  }

// Context props now use SecretObject for secret type
interface SecretsContextProps {
    secret: SecretObject | null;
    setSecret: (secret: SecretObject) => void;
  }
  
  // Define the SecretsProviderProps interface to accept children
  interface SecretsProviderProps {
    children: ReactNode;
  }

// Default context values
const SecretsContext = createContext<SecretsContextProps | undefined>(undefined);

export const SecretsProvider: React.FC<SecretsProviderProps> = ({ children }) => {
  // Load secret from localStorage if available, otherwise start with null
  const [secret, setSecret] = useState<SecretObject | null>(null);

  useEffect(() => {
      // Assuming you get the secret from an API or environment variable
      const fetchSecret = async () => {
        const url = GET_SECRETS;
        try {
          const secretValue = await makeAuthenticatedGet(url); // Fetch the secret here
          setSecret(secretValue.secret); // Set the secret in context
        } catch (error) {
          console.error("Error fetching the secret:", error);
        }
      };
  
      fetchSecret();
    }, []); // Dependency array ensures this runs on initial load


  return (
    <SecretsContext.Provider value={{ secret, setSecret }}>
      {children}
    </SecretsContext.Provider>
  );
};

export const useSecrets = () => {
  const context = useContext(SecretsContext);
  if (!context) {
    throw new Error("useSecrets must be used within a SecretsProvider");
  }
  return context;
};