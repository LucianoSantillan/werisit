import { InputLabel, Box } from '@mui/material';
import React, { FC } from 'react';
// Import Controller

import useCreateItem from 'components/CreateItem/useCreateItem';

import SaveButton from '../../../../packages/ui/src/components/ui/Buttons/SaveButton/SaveButton';



export const CREATE_ITEM_DATA_TEST_ID = "CreateItem";

const CreateItem: FC = () => {
    const {
        form,
        boxes,
        isPending,
        saveItem,

    } = useCreateItem();
    console.log({ boxes, form });

    return (
        <Box data-testid={CREATE_ITEM_DATA_TEST_ID}>
            <InputLabel>Name</InputLabel>
            <SaveButton
                onClick={saveItem}
                disabled={false}
                loading={isPending} />
        </Box>
    );
};

export default CreateItem;