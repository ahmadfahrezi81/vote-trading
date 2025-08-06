"use client";

import { useState, useEffect } from "react";
import Layout from "./components/Layout";
import Auth from "./components/Auth";
import TradeForm from "./components/TradeForm";
import TradeCard from "./components/TradeCard";
import { supabase } from "../lib/supabase";
import { Trade } from "../lib/types.ts";
import { User } from "@supabase/supabase-js";

export default function Home() {
    const [user, setUser] = useState<User | null>(null);
    const [trades, setTrades] = useState<Trade[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        checkUser();
        fetchTrades();

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
        });

        return () => subscription.unsubscribe();
    }, []);

    async function checkUser() {
        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            setUser(user);
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    }

    async function fetchTrades() {
        try {
            const { data, error } = await supabase
                .from("trade_stats")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) throw error;
            setTrades(data || []);
        } catch (error) {
            console.log("Error fetching trades:", error);
        }
    }

    function handleTradeCreated(newTrade: Trade) {
        fetchTrades(); // Refresh the list
    }

    if (loading) {
        return (
            <Layout user={user}>
                <div className="text-center">Loading...</div>
            </Layout>
        );
    }

    if (!user) {
        return (
            <Layout user={user}>
                <Auth />
            </Layout>
        );
    }

    return (
        <Layout user={user}>
            <div className="max-w-2xl mx-auto">
                <TradeForm onTradeCreated={handleTradeCreated} />

                <div className="space-y-6">
                    {trades.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            No trades posted yet. Be the first to share a trade!
                        </div>
                    ) : (
                        trades.map((trade) => (
                            <TradeCard key={trade.id} trade={trade} />
                        ))
                    )}
                </div>
            </div>
        </Layout>
    );
}
