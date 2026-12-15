import { createContext, useContext } from 'react';

export const GuildContext = createContext(null);
export const useGuild = () => useContext(GuildContext);
