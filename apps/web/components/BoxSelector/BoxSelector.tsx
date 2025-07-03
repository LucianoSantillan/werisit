import ClearIcon from '@mui/icons-material/Clear';
import { useTranslation } from 'next-i18next';
import React from 'react';
import { Space } from '@/domainOLD/box';
import { InputLabel, Select } from '@fordevreason/ui';

interface BoxSelectorProps {
    boxId: number | undefined;
    boxes?: Space[];
    onSpaceClick: (id: number) => void;
    label?: string;
    onClear: () => void;
}

const BoxSelector: React.FC<BoxSelectorProps> = ({ boxId, boxes, onSpaceClick, label, onClear }) => {
    const { t } = useTranslation();
    const defaultLabel = t('select_box');
    const loadingData = !boxes;

    const options = loadingData
        ? [{ value: "LOADING-DATA", label: t("loading_data"), disabled: true }]
        : (boxes ?? []).map(box => ({
            value: box.id,
            label: box.name,
        }));

    return (
        <div data-testid="BoxSelector" style={{ display: 'flex', alignItems: 'flex-start', width: '100%', flexDirection: "column" }}>
            <InputLabel id="box-selector-label" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flexShrink: 0 }}>
                {label || defaultLabel}
            </InputLabel>
            <Select
                labelId="box-selector-label"
                id="box-selector"
                value={boxId !== undefined ? boxId : ""}
                onChange={value => {
                }}
                options={[
                    { value: "", label: t("select_box") },
                    ...options
                ]}
                displayEmpty
                disabled={loadingData}
            />
        </div>
    );
};

export default BoxSelector;