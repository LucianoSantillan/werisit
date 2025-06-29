import { InputLabel, Select, MenuItem, SelectChangeEvent } from "@mui/material";
import React from "react";

interface ColorSelectorProps {
    color: string | null;
    onChange: (event: SelectChangeEvent<string>) => void;
}

const ColorSelector: React.FC<ColorSelectorProps> = ({ color, onChange }) => {
    //  throw new Error("This is a test error in CreateItem component"); 

    return (
        <>
            <InputLabel>Color</InputLabel>
            <Select
                value={color || ""}
                onChange={onChange}
                displayEmpty
                fullWidth
            >
                <MenuItem value="" disabled>
                    Select a color
                </MenuItem>
                <MenuItem value="Rojo">Rojo</MenuItem>
                <MenuItem value="Azul">Azul</MenuItem>
                <MenuItem value="Amarillo">Amarillo</MenuItem>
                <MenuItem value="Verde">Verde</MenuItem>
                <MenuItem value="Naranja">Naranja</MenuItem>
                <MenuItem value="Violeta">Violeta</MenuItem>
                <MenuItem value="Rosa">Rosa</MenuItem>
                <MenuItem value="Negro">Negro</MenuItem>
                <MenuItem value="Blanco">Blanco</MenuItem>
                <MenuItem value="Gris">Gris</MenuItem>
                <MenuItem value="Marrón">Marrón</MenuItem>
            </Select>
        </>
    );
};

export default ColorSelector;