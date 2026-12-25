import { createContext } from 'react';

/** Goes up by one each time something changes on the server. Stays 0 outside the logged-in pages. */
export const LiveContext = createContext(0);
