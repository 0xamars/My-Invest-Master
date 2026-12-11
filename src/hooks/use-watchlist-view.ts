"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  loadWatchlistViewFromCloud,
  saveWatchlistViewToCloud,
} from "@/lib/supabase/user-data";
import {
  defaultWatchlistGroups,
  parseWatchlistGroups,
  type WatchlistGroupId,
  type WatchlistGroupPrefs,
} from "@/lib/watchlist/criteria";

const SAVE_DEBOUNCE_MS = 500;

export function useWatchlistView(enabled: boolean) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [groups, setGroups] = useState<WatchlistGroupPrefs>(defaultWatchlistGroups);
  const readyRef = useRef(false);
  const dirtyRef = useRef(false);
  const groupsRef = useRef(groups);
  groupsRef.current = groups;

  useEffect(() => {
    if (!enabled || isAuthLoading) return;
    let cancelled = false;
    readyRef.current = true;
    async function load() {
      if (!user || !isSupabaseConfigured()) {
        if (!cancelled) {
          setGroups(defaultWatchlistGroups());
          readyRef.current = true;
        }
        return;
      }
      try {
        const remote = await loadWatchlistViewFromCloud(user.id);
        if (!cancelled && !dirtyRef.current) {
          setGroups(parseWatchlistGroups(remote));
        }
      } catch {
        if (!cancelled) setGroups(defaultWatchlistGroups());
      } finally {
        if (!cancelled) readyRef.current = true;
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled, isAuthLoading, user]);

  useEffect(() => {
    if (
      !enabled ||
      !readyRef.current ||
      !dirtyRef.current ||
      !user ||
      !isSupabaseConfigured()
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      void saveWatchlistViewToCloud(user.id, { groups: groupsRef.current }).catch(
        () => {
          // A failed save keeps the toggles for this visit.
        },
      );
    }, SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, groups, user]);

  const toggleGroup = useCallback((id: WatchlistGroupId) => {
    dirtyRef.current = true;
    setGroups((current) => ({ ...current, [id]: !current[id] }));
  }, []);

  return { groups, toggleGroup };
}
