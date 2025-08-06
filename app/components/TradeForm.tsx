"use client";

import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { supabase } from "../../lib/supabase";
import { Trade } from "../../lib/types.ts";

interface TradeFormProps {
    onTradeCreated?: (trade: Trade) => void;
}

export default function TradeForm({ onTradeCreated }: TradeFormProps) {
    const [ticker, setTicker] = useState("");
    const [tradeValue, setTradeValue] = useState("");
    const [description, setDescription] = useState("");
    const [image, setImage] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);

    const onDrop = (acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            setImage(acceptedFiles[0]);
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            "image/*": [".jpeg", ".jpg", ".png", ".gif"],
        },
        maxFiles: 1,
    });

    async function uploadImage(file: File) {
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        const fileExt = file.name.split(".").pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;

        const { data, error } = await supabase.storage
            .from("trade-images")
            .upload(fileName, file);

        if (error) throw error;

        const {
            data: { publicUrl },
        } = supabase.storage.from("trade-images").getPublicUrl(fileName);

        return publicUrl;
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            let imageUrl = null;
            if (image) {
                imageUrl = await uploadImage(image);
            }

            const { data, error } = await supabase
                .from("trades")
                .insert([
                    {
                        user_id: user.id,
                        ticker: ticker.toUpperCase(),
                        trade_value: parseFloat(tradeValue),
                        description,
                        image_url: imageUrl,
                    },
                ])
                .select();

            if (error) throw error;

            setTicker("");
            setTradeValue("");
            setDescription("");
            setImage(null);

            if (onTradeCreated && data[0]) onTradeCreated(data[0]);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            alert(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="bg-white shadow-md rounded px-8 pt-6 pb-8 mb-6">
            <h2 className="text-xl font-bold mb-4">Post a New Trade</h2>
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-gray-700 text-sm font-bold mb-2">
                            Ticker Symbol
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. AAPL"
                            value={ticker}
                            onChange={(e) => setTicker(e.target.value)}
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-gray-700 text-sm font-bold mb-2">
                            Trade Value ($)
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            placeholder="1000.00"
                            value={tradeValue}
                            onChange={(e) => setTradeValue(e.target.value)}
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            required
                        />
                    </div>
                </div>

                <div className="mb-4">
                    <label className="block text-gray-700 text-sm font-bold mb-2">
                        Description
                    </label>
                    <textarea
                        placeholder="Describe your trade rationale..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline h-24"
                        rows={3}
                    />
                </div>

                <div className="mb-6">
                    <label className="block text-gray-700 text-sm font-bold mb-2">
                        Trade Screenshot/Chart
                    </label>
                    <div
                        {...getRootProps()}
                        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                            isDragActive
                                ? "border-blue-400 bg-blue-50"
                                : "border-gray-300 hover:border-gray-400"
                        }`}
                    >
                        <input {...getInputProps()} />
                        {image ? (
                            <div>
                                <p className="text-green-600">
                                    Selected: {image.name}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setImage(null)}
                                    className="mt-2 text-sm text-red-600 hover:text-red-800"
                                >
                                    Remove
                                </button>
                            </div>
                        ) : (
                            <div>
                                <p className="text-gray-600">
                                    {isDragActive
                                        ? "Drop the image here"
                                        : "Drag & drop an image here, or click to select"}
                                </p>
                                <p className="text-sm text-gray-500 mt-2">
                                    PNG, JPG, GIF up to 10MB
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline disabled:opacity-50 w-full"
                >
                    {loading ? "Creating Trade..." : "Post Trade"}
                </button>
            </form>
        </div>
    );
}
