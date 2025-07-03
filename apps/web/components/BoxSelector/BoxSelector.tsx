import ClearIcon from '@mui/icons-material/Clear';
import { Select, MenuItem, IconButton, InputAdornment, FormControl } from '@mui/material';
import { useTranslation } from 'next-i18next';
import React from 'react';
// import { useTranslation } from 'next-i18next';

import { Space } from '@/domainOLD/box';
import { InputLabel } from '@fordevreason/ui';

interface BoxSelectorProps {
    boxId: number | undefined;
    boxes?: Space[];
    onSpaceClick: (id: number) => void;
    label?: string;
    onClear: () => void; // Add a prop for the clear function
}

const BoxSelector: React.FC<BoxSelectorProps> = ({ boxId, boxes, onSpaceClick, label, onClear }) => {
    const { t } = useTranslation();
    const defaultLabel = t('select_box');
    const LOADING_DATA_VALUE = "LOADING-DATA";
    const loadingData = !boxes

    return (
        <div data-testid="BoxSelector" style={{ display: 'flex', alignItems: 'flex-start', width: '100%', flexDirection: "column" }}>
            <InputLabel id="box-selector-label" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flexShrink: 0 }}>
                {label || defaultLabel}
            </InputLabel>
            <FormControl variant="outlined" style={{ width: '100%' }}>
                {boxes && (
                    <Select
                        labelId="box-selector-label"
                        id="box-selector"
                        value={boxId !== undefined ? boxId : ""}
                        onChange={(event) => {
                            const value = event.target.value;
                            if (value === "") {
                                onClear(); // Clear selection when empty is chosen
                            } else {
                                onSpaceClick(Number(value)); // Ensure number type
                            }
                        }}
                        displayEmpty
                        disabled={loadingData}
                        endAdornment={
                            boxId ? (
                                <InputAdornment position="end">
                                    <IconButton onClick={onClear} aria-label={t('clear')}>
                                        <ClearIcon />
                                    </IconButton>
                                </InputAdornment>
                            ) : null
                        }
                    >
                        <MenuItem value="">
                            <em>{t("select_box")}</em>
                        </MenuItem>

                        {loadingData ? (
                            <MenuItem value="LOADING-DATA" disabled>
                                {t("loading_data")}
                            </MenuItem>
                        ) : (
                            boxes.map((box) => (
                                <MenuItem key={box.id} value={box.id}>
                                    {box.name}
                                </MenuItem>
                            ))
                        )}
                    </Select>
                )}

            </FormControl>
        </div>
    );
};

export default BoxSelector;