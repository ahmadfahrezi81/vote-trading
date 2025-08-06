export interface Trade {
    id: string;
    created_at: string;
    updated_at: string;
    user_id: string;
    ticker: string;
    trade_value: number;
    image_url?: string;
    description?: string;
    status: "active" | "closed" | "expired";
    expires_at: string;
    total_votes?: number;
    long_votes?: number;
    short_votes?: number;
    avg_long_confidence?: number;
    avg_short_confidence?: number;
    avg_confidence?: number;
    weighted_score?: number;
}

export interface Vote {
    id: string;
    created_at: string;
    trade_id: string;
    user_id: string;
    direction: "long" | "short";
    confidence: number;
}
