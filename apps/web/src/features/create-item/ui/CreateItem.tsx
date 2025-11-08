import { TextField } from '@fordevreason/ui';
import SaveButton from '@fordevreason/ui/components/ui/Buttons/SaveButton/SaveButton';
import { InputLabel, Box } from '@mui/material';
import { FC } from 'react';
import { Controller } from 'react-hook-form';

import { useCreateItem } from '../model/useCreateItem';

export const CREATE_ITEM_DATA_TEST_ID = "CreateItem";

const CreateItem: FC = () => {
    const {
        isPending,
        control,
        saveItem,
    } = useCreateItem();

    return (
        <Box data-testid={CREATE_ITEM_DATA_TEST_ID}>
            <InputLabel>Name</InputLabel>
            <Controller
                name="name"
                control={control}
                render={({ field }) => (
                    <TextField
                        {...field}
                        id="outlined-basic"
                        variant="outlined"
                        autoComplete="off"
                    />
                )}
            />
            <InputLabel sx={{ mt: 2 }}>Quantity</InputLabel>
            <Controller
                name="quantity"
                control={control}
                render={({ field }) => (
                    <TextField
                        {...field}
                        type="number"
                        variant="outlined"
                        autoComplete="off"
                        inputProps={{ min: 0 }}
                    />
                )}
            />
            <SaveButton
                onClick={saveItem}
                disabled={false}
                loading={isPending} />
        </Box>
    );
};

export default CreateItem;