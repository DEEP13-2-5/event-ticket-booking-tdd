import mongoose from 'mongoose';

export async function connectToDatabase(uri = process.env.mongo_uri): Promise<void> {
  if (!uri?.trim()) {
    throw new Error('mongo_uri must be configured before starting the API');
  }
  await mongoose.connect(uri);
}
