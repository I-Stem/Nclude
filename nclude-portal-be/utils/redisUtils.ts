import {createClient} from 'redis';

const { REDIS_SERVER_URL, REDIS_SERVER_PORT} = process.env;

export async function checkKeyInRedis(key: string) {
    try {
      const redisClient = createClient({ url: `redis://${REDIS_SERVER_URL}:${REDIS_SERVER_PORT}` });
      redisClient.on("error", (error) => console.error(`Error : ${error}`));
      await redisClient.connect();
      const pong = await redisClient.ping();
      console.log('Connected:', pong);
  
      const exists = await redisClient.exists(key);
      console.log(`Session "${key}" exists:`, exists === 1);
      await redisClient.quit();
      return exists === 1;
    } catch (err) {
      console.error('Connection error:', err);
    }
    return false;
  }