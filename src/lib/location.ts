import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

import { supabase } from './supabase';

export type LocState = 'unknown' | 'granted' | 'denied';

// sends an approximate position to the server (snapped there to ~110 m)
export async function pushLocation(): Promise<boolean> {
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const { error } = await supabase.rpc('set_location', { lat: pos.coords.latitude, lng: pos.coords.longitude });
  return !error;
}

export function useLocation(autoAsk: boolean) {
  const [state, setState] = useState<LocState>('unknown');

  const ask = useCallback(async () => {
    try {
      const r = await Location.requestForegroundPermissionsAsync();
      if (r.status !== 'granted') { setState('denied'); return false; }
      setState('granted');
      return await pushLocation();
    } catch {
      setState('denied');
      return false;
    }
  }, []);

  useEffect(() => {
    let alive = true;
    Location.getForegroundPermissionsAsync().then(async (r) => {
      if (!alive) return;
      if (r.status === 'granted') { setState('granted'); await pushLocation().catch(() => {}); }
      else if (autoAsk && r.canAskAgain) await ask();
      else setState('denied');
    }).catch(() => { if (alive) setState('denied'); });
    return () => { alive = false; };
  }, [autoAsk, ask]);

  return { state, ask };
}
