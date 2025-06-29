import { createContext, useState, useContext } from 'react';

interface SidebarContextProps {
    isOpen: boolean;
    toggleSidebar: () => void;
    expanded: number[];
    setExpanded: React.Dispatch<React.SetStateAction<number[]>>;
    allItemsId: number;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const SidebarContext = createContext<SidebarContextProps | undefined>(undefined);

export const SidebarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [isOpen, setIsOpen] = useState(false);

    const toggleSidebar = () => {
        setIsOpen(!isOpen);
    };

    const allItemsId = 100;

    const [expanded, setExpanded] = useState<number[]>([allItemsId]); // Nuevo estado para controlar la expansión

    return (
        <SidebarContext.Provider value={{ isOpen, toggleSidebar, expanded, setExpanded, allItemsId, setIsOpen }}>
            {children}
        </SidebarContext.Provider>
    );
};

export const useSidebar = (): SidebarContextProps => {
    const context = useContext(SidebarContext);
    if (!context) {
        throw new Error('useSidebar must be used within a SidebarProvider');
    }
    return context;
};