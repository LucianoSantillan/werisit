import { TextField } from '@fordevreason/ui';
import SaveButton from '@fordevreason/ui/components/ui/Buttons/SaveButton/SaveButton';
import { InputLabel, Box } from '@mui/material';
import { FC } from 'react';
import { Controller } from 'react-hook-form';


import { useCreateSpace } from './useCreateSpace';

export const CREATE_SPACE_DATA_TEST_ID = "CreateSpace";

const CreateSpace: FC = () => {
    const {
        isPending,
        control,
        saveSpace,
    } = useCreateSpace();

    return (
        <Box data-testid={CREATE_SPACE_DATA_TEST_ID}>
            <InputLabel>Space Name</InputLabel>
            <Controller
                name="name"
                control={control}
                render={({ field }) => (
                    <TextField
                        {...field}
                        id="space-name-input"
                        variant="outlined"
                        autoComplete="off"
                    />
                )}
            />
          
            <SaveButton
                onClick={saveSpace}
                disabled={false}
                loading={isPending} />
        </Box>
    );
};

export default CreateSpace;