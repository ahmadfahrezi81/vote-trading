"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { Trade, Vote } from "../../lib/types.ts";
import { RealtimeChannel } from "@supabase/supabase-js";

interface TradeCardProps {
    trade: Trade;
}

export default function TradeCard({ trade: initialTrade }: TradeCardProps) {
    const [trade, setTrade] = useState<Trade>(initialTrade);
    const [userVote, setUserVote] = useState<Vote | null>(null);
    const [voting, setVoting] = useState(false);

    // useEffect(() => {
    //     fetchUserVote();

    //     // Subscribe to vote changes
    //     const subscription = supabase
    //         .channel(`trade-${trade.id}`)
    //         .on(
    //             "postgres_changes",
    //             {
    //                 event: "*",
    //                 schema: "public",
    //                 table: "votes",
    //                 filter: `trade_id=eq.${trade.id}`,
    //             },
    //             () => fetchTradeStats()
    //         )
    //         .subscribe();

    //     return () => subscription.unsubscribe();
    // }, [trade.id]);
    useEffect(() => {
        let channel: RealtimeChannel;

        const setupSubscription = async () => {
            await fetchUserVote();

            channel = supabase.channel(`trade-${trade.id}`).on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "votes",
                    filter: `trade_id=eq.${trade.id}`,
                },
                () => fetchTradeStats()
            );

            await channel.subscribe();
        };

        setupSubscription();

        return () => {
            if (channel) {
                channel.unsubscribe();
            }
        };
    }, [trade.id]);

    async function fetchUserVote() {
        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) return;

            const { data } = await supabase
                .from("votes")
                .select("*")
                .eq("trade_id", trade.id)
                .eq("user_id", user.id)
                .single();

            setUserVote(data);
        } catch (error) {
            // No vote exists yet
        }
    }

    async function fetchTradeStats() {
        const { data } = await supabase
            .from("trade_stats")
            .select("*")
            .eq("id", trade.id)
            .single();

        if (data) {
            setTrade(data);
        }
    }

    async function submitVote(direction: "long" | "short", confidence: number) {
        setVoting(true);
        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Please sign in to vote");

            if (userVote) {
                // Update existing vote
                const { error } = await supabase
                    .from("votes")
                    .update({ direction, confidence })
                    .eq("id", userVote.id);

                if (error) throw error;
            } else {
                // Create new vote
                const { error } = await supabase.from("votes").insert([
                    {
                        trade_id: trade.id,
                        user_id: user.id,
                        direction,
                        confidence,
                    },
                ]);

                if (error) throw error;
            }

            await fetchUserVote();
            await fetchTradeStats();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            alert(error.message);
        } finally {
            setVoting(false);
        }
    }

    const longPercentage =
        (trade.total_votes ?? 0) > 0
            ? ((trade.long_votes ?? 0) / (trade.total_votes ?? 0)) * 100
            : 0;
    const shortPercentage =
        (trade.total_votes ?? 0) > 0
            ? ((trade.short_votes ?? 0) / (trade.total_votes ?? 0)) * 100
            : 0;

    return (
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="text-xl font-bold">{trade.ticker}</h3>
                    <p className="text-gray-600">
                        ${trade.trade_value?.toLocaleString()}
                    </p>
                </div>
                <div className="text-right">
                    <p className="text-sm text-gray-500">
                        {new Date(trade.created_at).toLocaleDateString()}
                    </p>
                    <p className="text-sm font-semibold">
                        Votes: {trade.total_votes || 0}
                    </p>
                </div>
            </div>

            {trade.image_url && (
                <img
                    src={trade.image_url}
                    alt="Trade chart"
                    className="w-full h-64 object-cover rounded mb-4"
                />
            )}

            {trade.description && (
                <p className="text-gray-700 mb-4">{trade.description}</p>
            )}

            {/* Voting Results */}
            <div className="mb-4">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">
                        Community Sentiment
                    </span>
                    <span className="text-sm text-gray-500">
                        Score: {trade.weighted_score || 0}
                    </span>
                </div>

                <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                    <div className="flex h-full rounded-full overflow-hidden">
                        <div
                            className="bg-green-500 transition-all duration-300"
                            style={{ width: `${longPercentage}%` }}
                        ></div>
                        <div
                            className="bg-red-500 transition-all duration-300"
                            style={{ width: `${shortPercentage}%` }}
                        ></div>
                    </div>
                </div>

                <div className="flex justify-between text-sm">
                    <span className="text-green-600">
                        Long: {trade.long_votes || 0} (
                        {longPercentage.toFixed(1)}%)
                        {trade.avg_long_confidence &&
                            ` - Avg: ${trade.avg_long_confidence}/5`}
                    </span>
                    <span className="text-red-600">
                        Short: {trade.short_votes || 0} (
                        {shortPercentage.toFixed(1)}%)
                        {trade.avg_short_confidence &&
                            ` - Avg: ${trade.avg_short_confidence}/5`}
                    </span>
                </div>
            </div>

            {/* Voting Interface */}
            <div className="border-t pt-4">
                <p className="text-sm font-medium mb-3">Cast your vote:</p>

                {userVote && (
                    <div className="mb-3 p-2 bg-blue-50 rounded text-sm">
                        Your vote: <strong>{userVote.direction}</strong> with
                        confidence <strong>{userVote.confidence}/5</strong>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                    {/* Long Votes */}
                    <div>
                        <p className="text-sm font-medium text-green-600 mb-2">
                            Go Long
                        </p>
                        <div className="flex flex-wrap gap-1">
                            {[1, 2, 3, 4, 5].map((confidence) => (
                                <button
                                    key={`long-${confidence}`}
                                    onClick={() =>
                                        submitVote("long", confidence)
                                    }
                                    disabled={voting}
                                    className={`px-2 py-1 text-xs rounded border transition-colors ${
                                        userVote?.direction === "long" &&
                                        userVote?.confidence === confidence
                                            ? "bg-green-500 text-white border-green-500"
                                            : "bg-white text-green-600 border-green-300 hover:bg-green-50"
                                    } disabled:opacity-50`}
                                >
                                    {confidence}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Short Votes */}
                    <div>
                        <p className="text-sm font-medium text-red-600 mb-2">
                            Go Short
                        </p>
                        <div className="flex flex-wrap gap-1">
                            {[1, 2, 3, 4, 5].map((confidence) => (
                                <button
                                    key={`short-${confidence}`}
                                    onClick={() =>
                                        submitVote("short", confidence)
                                    }
                                    disabled={voting}
                                    className={`px-2 py-1 text-xs rounded border transition-colors ${
                                        userVote?.direction === "short" &&
                                        userVote?.confidence === confidence
                                            ? "bg-red-500 text-white border-red-500"
                                            : "bg-white text-red-600 border-red-300 hover:bg-red-50"
                                    } disabled:opacity-50`}
                                >
                                    {confidence}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// "use client";

// import { useState, useEffect } from "react";
// import Image from "next/image";
// import { supabase } from "../../lib/supabase";
// import { Trade, Vote } from "../../lib/types.ts";

// interface TradeCardProps {
//     trade: Trade;
// }

// export default function TradeCard({ trade: initialTrade }: TradeCardProps) {
//     const [trade, setTrade] = useState<Trade>(initialTrade);
//     const [userVote, setUserVote] = useState<Vote | null>(null);
//     const [voting, setVoting] = useState(false);

//     useEffect(() => {
//         const fetchUserVote = async () => {
//             try {
//                 const {
//                     data: { user },
//                 } = await supabase.auth.getUser();
//                 if (!user) return;

//                 const { data } = await supabase
//                     .from("votes")
//                     .select("*")
//                     .eq("trade_id", trade.id)
//                     .eq("user_id", user.id)
//                     .single();

//                 setUserVote(data);
//             } catch (error) {
//                 // No vote exists yet
//                 console.log(error);
//             }
//         };

//         const fetchTradeStats = async () => {
//             const { data } = await supabase
//                 .from("trade_stats")
//                 .select("*")
//                 .eq("id", trade.id)
//                 .single();

//             if (data) {
//                 setTrade(data);
//             }
//         };

//         fetchUserVote();

//         const subscription = supabase
//             .channel(`trade-${trade.id}`)
//             .on(
//                 "postgres_changes",
//                 {
//                     event: "*",
//                     schema: "public",
//                     table: "votes",
//                     filter: `trade_id=eq.${trade.id}`,
//                 },
//                 () => {
//                     fetchTradeStats();
//                 }
//             )
//             .subscribe();

//         return () => {
//             supabase.removeChannel(subscription);
//         };
//     }, [trade.id]);

//     async function submitVote(direction: "long" | "short", confidence: number) {
//         setVoting(true);
//         try {
//             const {
//                 data: { user },
//             } = await supabase.auth.getUser();
//             if (!user) throw new Error("Please sign in to vote");

//             if (userVote) {
//                 const { error } = await supabase
//                     .from("votes")
//                     .update({ direction, confidence })
//                     .eq("id", userVote.id);

//                 if (error) throw error;
//             } else {
//                 const { error } = await supabase.from("votes").insert([
//                     {
//                         trade_id: trade.id,
//                         user_id: user.id,
//                         direction,
//                         confidence,
//                     },
//                 ]);

//                 if (error) throw error;
//             }

//             // Re-fetch after vote
//             const { data } = await supabase
//                 .from("votes")
//                 .select("*")
//                 .eq("trade_id", trade.id)
//                 .eq("user_id", user.id)
//                 .single();

//             setUserVote(data);

//             const stats = await supabase
//                 .from("trade_stats")
//                 .select("*")
//                 .eq("id", trade.id)
//                 .single();

//             if (stats.data) setTrade(stats.data);
//         } catch (error: unknown) {
//             if (error instanceof Error) {
//                 alert(error.message);
//             } else {
//                 alert("An unexpected error occurred.");
//             }
//         } finally {
//             setVoting(false);
//         }
//     }

//     const longPercentage =
//         (trade.total_votes ?? 0) > 0
//             ? ((trade.long_votes ?? 0) / (trade.total_votes ?? 0)) * 100
//             : 0;
//     const shortPercentage =
//         (trade.total_votes ?? 0) > 0
//             ? ((trade.short_votes ?? 0) / (trade.total_votes ?? 0)) * 100
//             : 0;

//     return (
//         <div className="bg-white rounded-lg shadow-md p-6 mb-6">
//             <div className="flex justify-between items-start mb-4">
//                 <div>
//                     <h3 className="text-xl font-bold">{trade.ticker}</h3>
//                     <p className="text-gray-600">
//                         ${trade.trade_value?.toLocaleString()}
//                     </p>
//                 </div>
//                 <div className="text-right">
//                     <p className="text-sm text-gray-500">
//                         {new Date(trade.created_at).toLocaleDateString()}
//                     </p>
//                     <p className="text-sm font-semibold">
//                         Votes: {trade.total_votes || 0}
//                     </p>
//                 </div>
//             </div>

//             {trade.image_url && (
//                 <Image
//                     src={trade.image_url}
//                     alt="Trade chart"
//                     width={800}
//                     height={400}
//                     className="w-full h-64 object-cover rounded mb-4"
//                 />
//             )}

//             {trade.description && (
//                 <p className="text-gray-700 mb-4">{trade.description}</p>
//             )}

//             {/* Voting Results */}
//             <div className="mb-4">
//                 <div className="flex justify-between items-center mb-2">
//                     <span className="text-sm font-medium">
//                         Community Sentiment
//                     </span>
//                     <span className="text-sm text-gray-500">
//                         Score: {trade.weighted_score || 0}
//                     </span>
//                 </div>

//                 <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
//                     <div className="flex h-full rounded-full overflow-hidden">
//                         <div
//                             className="bg-green-500 transition-all duration-300"
//                             style={{ width: `${longPercentage}%` }}
//                         ></div>
//                         <div
//                             className="bg-red-500 transition-all duration-300"
//                             style={{ width: `${shortPercentage}%` }}
//                         ></div>
//                     </div>
//                 </div>

//                 <div className="flex justify-between text-sm">
//                     <span className="text-green-600">
//                         Long: {trade.long_votes || 0} (
//                         {longPercentage.toFixed(1)}%)
//                         {trade.avg_long_confidence &&
//                             ` - Avg: ${trade.avg_long_confidence}/5`}
//                     </span>
//                     <span className="text-red-600">
//                         Short: {trade.short_votes || 0} (
//                         {shortPercentage.toFixed(1)}%)
//                         {trade.avg_short_confidence &&
//                             ` - Avg: ${trade.avg_short_confidence}/5`}
//                     </span>
//                 </div>
//             </div>

//             {/* Voting Interface */}
//             <div className="border-t pt-4">
//                 <p className="text-sm font-medium mb-3">Cast your vote:</p>

//                 {userVote && (
//                     <div className="mb-3 p-2 bg-blue-50 rounded text-sm">
//                         Your vote: <strong>{userVote.direction}</strong> with
//                         confidence <strong>{userVote.confidence}/5</strong>
//                     </div>
//                 )}

//                 <div className="grid grid-cols-2 gap-4">
//                     {/* Long Votes */}
//                     <div>
//                         <p className="text-sm font-medium text-green-600 mb-2">
//                             Go Long
//                         </p>
//                         <div className="flex flex-wrap gap-1">
//                             {[1, 2, 3, 4, 5].map((confidence) => (
//                                 <button
//                                     key={`long-${confidence}`}
//                                     onClick={() =>
//                                         submitVote("long", confidence)
//                                     }
//                                     disabled={voting}
//                                     className={`px-2 py-1 text-xs rounded border transition-colors ${
//                                         userVote?.direction === "long" &&
//                                         userVote?.confidence === confidence
//                                             ? "bg-green-500 text-white border-green-500"
//                                             : "bg-white text-green-600 border-green-300 hover:bg-green-50"
//                                     } disabled:opacity-50`}
//                                 >
//                                     {confidence}
//                                 </button>
//                             ))}
//                         </div>
//                     </div>

//                     {/* Short Votes */}
//                     <div>
//                         <p className="text-sm font-medium text-red-600 mb-2">
//                             Go Short
//                         </p>
//                         <div className="flex flex-wrap gap-1">
//                             {[1, 2, 3, 4, 5].map((confidence) => (
//                                 <button
//                                     key={`short-${confidence}`}
//                                     onClick={() =>
//                                         submitVote("short", confidence)
//                                     }
//                                     disabled={voting}
//                                     className={`px-2 py-1 text-xs rounded border transition-colors ${
//                                         userVote?.direction === "short" &&
//                                         userVote?.confidence === confidence
//                                             ? "bg-red-500 text-white border-red-500"
//                                             : "bg-white text-red-600 border-red-300 hover:bg-red-50"
//                                     } disabled:opacity-50`}
//                                 >
//                                     {confidence}
//                                 </button>
//                             ))}
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// }
