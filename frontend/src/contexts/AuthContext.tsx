import React, { createContext, useContext, useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export interface User {
    id: number;
    name: string;
    email: string;
    roles?: Array<{ name: string }>;
    karyawan?: {
        id: number;
        nama: string;
        nip: string | null;
        jabatan: string;
        foto?: {
            thumb: string;
            url: string;
        };
        no_hp?: string | null;
    };
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    login: (token: string, user: User) => void;
    logout: () => void;
    setUser: (user: User) => void;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const savedToken = localStorage.getItem('auth_token');
    if (savedToken) {
        api.setToken(savedToken);
    }

    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(savedToken);
    const [isLoading, setIsLoading] = useState(true);
    const queryClient = useQueryClient();

    useEffect(() => {
        const initAuth = async () => {
            if (token) {
                try {
                    // Inject token for the initial check
                    api.setToken(token);
                    const response = await api.get<{ user: User }>('/me');
                    setUser(response.user);
                } catch (error) {
                    console.error('Failed to restore auth session:', error);
                    logout();
                }
            }
            setIsLoading(false);
        };

        initAuth();
    }, []);

    const login = (newToken: string, newUser: User) => {
        setToken(newToken);
        setUser(newUser);
        localStorage.setItem('auth_token', newToken);
        api.setToken(newToken);
        queryClient.clear();
    };

    const logout = async () => {
        if (token) {
            try {
                await api.post('/logout', {});
            } catch (error) {
                console.error('Logout error:', error);
            }
        }
        setToken(null);
        setUser(null);
        localStorage.removeItem('auth_token');
        api.setToken(null);
        queryClient.clear();
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, setUser, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
