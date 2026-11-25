import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { CloudError, toCloudError } from './errors';

/**
 * The one door to the online features. Every read and write is a database function (see supabase/migrations), called
 * with the signed-in person's own login. A failure always comes back as a CloudError with a short code.
 */
export async function callCloud<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!isSupabaseConfigured) throw new CloudError('unavailable');
  try {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) throw toCloudError(error);
    return data as T;
  } catch (err) {
    throw toCloudError(err);
  }
}
