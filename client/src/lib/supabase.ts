import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '@shared/schema';

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:service_rolesecret@db.yrlosdxiptyzzlhvkero.supabase.co:5432/postgres';

// Create the connection
const client = postgres(DATABASE_URL, { prepare: false });

// Create the drizzle instance
export const db = drizzle(client, { schema });

export type DbClient = typeof db;
