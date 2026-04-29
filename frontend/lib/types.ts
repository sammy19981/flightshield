export type RiskBand = "High" | "Medium" | "Low";

export interface FlightRecord {
  flight_id: string;
  flight_number: string;
  carrier: string;
  origin: string;
  origin_city: string;
  destination: string;
  destination_city: string;
  scheduled_departure: string;
  scheduled_arrival: string;
  distance: number;
  flight_date: string;
  disruption_risk: number;
  cancellation_risk: number;
  risk_band: RiskBand;
  top_factors: string[];
  recommendation: string;
  is_disrupted: number | null;
  is_cancelled: number | null;
}

export interface OverviewPayload {
  total_flights: number;
  band_counts: { High: number; Medium: number; Low: number };
  high_share: number;
  medium_share: number;
  avg_disruption_risk: number;
  cancel_watchlist: number;
  carriers_covered: number;
  airports_covered: number;
  scope?: string;
}

export interface CarrierDirectoryEntry {
  code: string;
  name: string;
  flights: number;
  avg_risk: number;
  high_share: number;
  origins: number;
  destinations: number;
}

export interface AirportAggregate {
  code: string;
  flights: number;
  avg_risk: number;
  avg_cancellation_risk: number;
  high_count: number;
  distinct_routes?: number;
}

export interface RouteAggregate {
  route: string;
  origin?: string;
  destination?: string;
  flights: number;
  avg_risk: number;
  avg_cancellation_risk?: number;
  high_count: number;
}

export interface CarrierAggregate {
  carrier: string;
  flights: number;
  avg_risk: number;
  high_share: number;
}

export interface NetworkPayload {
  band_counts: { High: number; Medium: number; Low: number };
  top_airports: AirportAggregate[];
  top_routes: RouteAggregate[];
  carriers: CarrierAggregate[];
  risk_distribution: { bin_lo: number; bin_hi: number; count: number }[];
  hourly_profile: { hour: number; flights: number; avg_risk: number }[];
}

export interface RoutesPayload {
  routes: RouteAggregate[];
  airports: AirportAggregate[];
}

export interface ModelPayload {
  metrics: {
    target: string;
    n_train: number;
    n_test: number;
    class_balance_train: { is_disrupted_rate: number; is_cancelled_rate: number };
    class_balance_test: { is_disrupted_rate: number; is_cancelled_rate: number };
    disruption_model: {
      roc_auc: number;
      average_precision: number;
      precision_at_0_5?: number;
      recall_at_0_5?: number;
      f1_at_0_5?: number;
      confusion_matrix_at_0_5?: number[][];
      [key: string]: unknown;
    };
    cancellation_model: { roc_auc: number; average_precision: number };
    feature_columns: string[];
    dataset_summary: {
      n_rows: number;
      n_carriers: number;
      n_origins: number;
      n_destinations: number;
      date_min?: string;
      date_max?: string;
      cancel_rate?: number;
      arr_del15_rate?: number;
    };
    training_time_seconds: number;
  };
  feature_importance: {
    feature: string;
    importance_mean: number;
    importance_std: number;
  }[];
}

export interface GovernancePayload {
  principles: { title: string; description: string }[];
  known_limitations: string[];
  fairness_watchpoints: { segment: string; risk: string; control: string }[];
  human_in_the_loop: string[];
  governance_posture: string[];
}
