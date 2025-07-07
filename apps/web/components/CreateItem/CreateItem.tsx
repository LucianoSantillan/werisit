import { InputLabel, Box } from '@mui/material';
import React, { FC } from 'react';
// Import Controller

import useCreateItem from 'components/CreateItem/useCreateItem';

import { ErrorBoundary } from '../ErrorBoundary/ErrorBoundary';
import FormTitle from '../FormTitle/FormTitle';
import SaveButton from '../SaveButton/SaveButton';



export const CREATE_ITEM_DATA_TEST_ID = "CreateItem";

const CreateItem: FC = () => {
    const {
        form,
        boxes,
        isPending,
        saveItem,

    } = useCreateItem();
    console.log({boxes, form});

    return (
        <Box data-testid={CREATE_ITEM_DATA_TEST_ID}>
            <ErrorBoundary>
                <FormTitle title="Create Item" />
                <InputLabel>Name</InputLabel>
                <SaveButton onClick={saveItem} 
                disabled={false} 
                loading={isPending} />
            </ErrorBoundary>
        </Box>
    );
};

export default CreateItem;