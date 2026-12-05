import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { supabase } from './supabase';

export type LocState = 'unknown' | 'granted' | 'denied';

type Coords = { latitude: number; longitude: number };

// browser: call geolocation directly with a timeout (Safari can otherwise hang forever)
function webPosition(): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) { reject(new Error('unsupported')); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
      (e) => reject(Object.assign(new Error(e.message), { denied: e.code === 1 })),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  });
}

async function position(): Promise<Coords> {
  if (Platform.OS === 'web') return webPosition();
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return pos.coords;
}

// sends an approximate position to the server (snapped there to ~110 m)
export async function pushLocation(): Promise<boolean> {
  const c = await position();
  const { error } = await supabase.rpc('set_location', { lat: c.latitude, lng: c.longitude });
  return !error;
}

export function useLocation(autoAsk: boolean) {
  const [state, setState] = useState<LocState>('unknown');

  const ask = useCallback(async () => {
    if (Platform.OS === 'web') {
      try { setState('granted'); return await pushLocation(); } catch { setState('denied'); return false; }
    }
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
    if (Platform.OS === 'web') {
      // ask only if the browser already allows it or autoAsk; a denied prompt can't be reopened from the page
      const perms = typeof navigator !== 'undefined' ? navigator.permissions : undefined;
      (perms ? perms.query({ name: 'geolocation' }).then((r) => r.state) : Promise.resolve('prompt'))
        .catch(() => 'prompt')
        .then((st) => {
          if (!alive) return;
          if (st === 'granted' || (st === 'prompt' && autoAsk)) ask();
          else setState('denied');
        });
      return () => { alive = false; };
    }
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
