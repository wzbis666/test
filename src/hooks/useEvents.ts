import { useCallback } from 'react';
import { useAppContext } from '../context/useAppContext';
import { generateId } from '../utils/id';
import { getEventsForDate } from '../utils/recurrence';
import { createDefaultEvent } from '../types';
import type { Event, EventInput } from '../types';

export function useEvents() {
  const { state, dispatch } = useAppContext();

  const createEvent = useCallback(
    (input: EventInput) => {
      const now = Date.now();
      const base = createDefaultEvent(input.date, input.startTime);
      const event: Event = {
        ...base,
        id: generateId(),
        title: input.title,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        tag: input.tag,
        note: input.note,
        isAllDay: input.isAllDay ?? false,
        endDate: input.endDate ?? input.date,
        recurrence: input.recurrence ?? { type: 'none', interval: 1 },
        reminderMinutes: input.reminderMinutes ?? 0,
        completed: input.completed ?? false,
        createdAt: now,
        updatedAt: now,
      };
      dispatch({ type: 'ADD_EVENT', payload: event });
      return event;
    },
    [dispatch]
  );

  const updateEvent = useCallback(
    (input: EventInput & { id: string }) => {
      const existing = state.events.find((e) => e.id === input.id);
      const event: Event = {
        id: input.id,
        title: input.title,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        tag: input.tag,
        note: input.note,
        isAllDay: input.isAllDay ?? false,
        endDate: input.endDate ?? input.date,
        recurrence: input.recurrence ?? { type: 'none', interval: 1 },
        reminderMinutes: input.reminderMinutes ?? 0,
        completed: input.completed ?? existing?.completed ?? false,
        createdAt: existing?.createdAt ?? Date.now(),
        updatedAt: Date.now(),
      };
      dispatch({ type: 'UPDATE_EVENT', payload: event });
      return event;
    },
    [dispatch, state.events]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_EVENT', payload: id });
    },
    [dispatch]
  );

  const addEvents = useCallback(
    (eventsToAdd: Event[]) => {
      dispatch({ type: 'ADD_EVENTS', payload: eventsToAdd });
    },
    [dispatch]
  );

  const getEventsByDate = useCallback(
    (date: string) => {
      return getEventsForDate(state.events, date)
        .sort((a, b) => {
          if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
          const [ah, am] = a.startTime.split(':').map(Number);
          const [bh, bm] = b.startTime.split(':').map(Number);
          return (ah! * 60 + am!) - (bh! * 60 + bm!);
        });
    },
    [state.events]
  );

  const getVisibleEventsByDate = useCallback(
    (date: string) => {
      const query = state.searchQuery.trim().toLocaleLowerCase();
      return getEventsByDate(date).filter((event) => {
        const matchesQuery = !query ||
          event.title.toLocaleLowerCase().includes(query) ||
          event.note.toLocaleLowerCase().includes(query);
        const matchesTag = state.filterTag === 'all' || event.tag === state.filterTag;
        return matchesQuery && matchesTag;
      });
    },
    [getEventsByDate, state.searchQuery, state.filterTag]
  );

  return {
    events: state.events,
    createEvent,
    updateEvent,
    deleteEvent,
    addEvents,
    getEventsByDate,
    getVisibleEventsByDate,
  };
}
