import React, { createContext, useState, useContext } from 'react';

interface SpaceMenuContextProps {
    anchorEl: HTMLElement | null;
    setAnchorEl: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
    setMenuSpaceId: React.Dispatch<React.SetStateAction<number | null>>;
    menuSpaceId: number | null;
    closeMenu: () => void;
}

const SpaceMenuContext = createContext<SpaceMenuContextProps | undefined>(undefined);

export const SpaceMenuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {


    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [menuSpaceId, setMenuSpaceId] = useState<number | null>(null);

    const closeMenu = () => {
        setAnchorEl(null);
    };

    return (
        <SpaceMenuContext.Provider value={{anchorEl, setAnchorEl, setMenuSpaceId, menuSpaceId, closeMenu}}>
            {children}
        </SpaceMenuContext.Provider>
    );
};

export const useSpaceMenu = (): SpaceMenuContextProps => {
    const context = useContext(SpaceMenuContext);
    if (!context) {
        throw new Error('useSpaceMenu must be used within a SpaceMenuProvider');
    }
    return context;
};