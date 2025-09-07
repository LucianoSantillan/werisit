import { InputLabel, Box } from '@mui/material';
import { FC } from 'react';
// Import Controller

import useCreateItem from '@/app/items/list/(components)/CreateItem/viewModel';

import SaveButton from '../../../../../../../packages/ui/src/components/ui/Buttons/SaveButton/SaveButton';
import { Controller } from 'react-hook-form';
import { TextField } from '@fordevreason/ui';



export const CREATE_ITEM_DATA_TEST_ID = "CreateItem";

const CreateItem: FC = () => {
    const {
        isPending,
        control,
        saveItem,
        items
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
            {items && items.length > 0 && (
                <Box mt={2}>
                    {items.map(item => (
                        <Box key={item.id}>
                            {item.name}
                        </Box>
                    ))}
                </Box>
            )}
            <SaveButton
                onClick={saveItem}
                disabled={false}
                loading={isPending} />
        </Box>
    );
};

export default CreateItem;