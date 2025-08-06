"use client";

import { supabase } from "../../lib/supabase";
import { User } from "@supabase/supabase-js";

interface LayoutProps {
    children: React.ReactNode;
    user: User | null;
}

export default function Layout({ children, user }: LayoutProps) {
    async function signOut() {
        await supabase.auth.signOut();
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <nav className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <h1 className="text-xl font-bold text-gray-900">
                                Vote Trading
                            </h1>
                        </div>
                        <div className="flex items-center space-x-4">
                            {user ? (
                                <>
                                    <span className="text-sm text-gray-700">
                                        Welcome, {user.email}
                                    </span>
                                    <button
                                        onClick={signOut}
                                        className="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
                                    >
                                        Sign Out
                                    </button>
                                </>
                            ) : (
                                <span className="text-sm text-gray-700">
                                    Please sign in to participate
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </nav>
            <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
                {children}
            </main>
        </div>
    );
}
