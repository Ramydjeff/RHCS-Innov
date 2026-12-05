export type DomainEventType =
  | "incident_generated"
  | "incident_stage_changed"
  | "mission_created"
  | "incident_resolved"
  | "asset_status_changed";

export interface DomainEvent {
  id: string;
  type: DomainEventType;
  asset_id: string;
  message: string;
  timestamp: string;
}

type Listener = (event: DomainEvent) => void;

class EventManager {
  private listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  createEvent(
    type: DomainEventType,
    asset_id: string,
    message: string
  ): DomainEvent {
    const event: DomainEvent = {
      id: `EVT-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 90 + 10)}`,
      type,
      asset_id,
      message,
      timestamp: new Date().toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    };
    this.listeners.forEach((listener) => listener(event));
    return event;
  }
}

export const eventManager = new EventManager();
