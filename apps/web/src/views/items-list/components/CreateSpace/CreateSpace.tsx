import { TextField } from '@fordevreason/ui';
import { InputLabel, Box } from '@mui/material';
import { FC } from 'react';
import { Controller } from 'react-hook-form';

import SaveButton from '@fordevreason/ui/components/ui/Buttons/SaveButton/SaveButton';

import { useCreateSpace } from './useCreateSpace';

export const CREATE_SPACE_DATA_TEST_ID = "CreateSpace";

const CreateSpace: FC = () => {
    const {
        isPending,
        control,
        saveSpace,
        spaces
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
            {spaces && spaces.length > 0 && (
                <Box mt={2}>
                    {spaces.map(space => (
                        <Box key={space.id}>
                            {space.name}
                        </Box>
                    ))}
                </Box>
            )}
            <SaveButton
                onClick={saveSpace}
                disabled={false}
                loading={isPending} />
        </Box>
    );
};

export default CreateSpace;