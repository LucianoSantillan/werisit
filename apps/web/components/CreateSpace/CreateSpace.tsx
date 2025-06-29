import { InputLabel, TextField } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { ChangeEvent, FC, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSpacesQuery } from '@/apps/web/hooks/api/useBoxesQuery';
import { createSpaceApiHandler, CreateSpaceApiHandlerParams } from '@/apps/web/routeHandlers/createSpace';
import ImageUploadButton from 'components/ImageUploadButton/ImageUploadButton';

import BoxSelector from '../BoxSelector/BoxSelector';
import FormTitle from '../FormTitle/FormTitle';
import ImagePreview from '../ImagePreview/ImagePreview';
import SaveButton from '../SaveButton/SaveButton';


const CreateSpace: FC<{
    onCreateSuccessfully: () => void,
    onCreateFailure: () => void
}> = ({ onCreateSuccessfully, onCreateFailure }) => {
    const { t } = useTranslation();
    const [name, setName] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [images, setImages] = useState<{ file: File; url: string }[]>([]);
    const { spaces: boxes, refetch } = useSpacesQuery({ pageNumber: undefined, filterText: undefined });
    const [boxId, setBoxId] = useState<number | undefined>(undefined);

    const { mutate: createBox, isPending } = useMutation({
        mutationFn: (newSpace: CreateSpaceApiHandlerParams) => createSpaceApiHandler(newSpace),
        onSuccess: () => {
            onCreateSuccessfully();
            setErrorMessage(null); // Clear any previous error message
        },
        onError: (error: unknown) => {
            if (isAxiosError(error) && error.response?.status === 400) {
                setErrorMessage(error.response?.data.message);
            } else {
                setErrorMessage(t('unexpected_error'));
            }
            onCreateFailure();
        },
    });

    const saveSpace = () => {
        createBox({ name, images: images.map(image => image.file), wrapperSpaceId: boxId });
    };

    const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
        setName(event.target.value);
    };

    const handleImageChange = (file: File) => {
        setImages([...images, { file, url: URL.createObjectURL(file) }]);
    };

    const handleRemoveImage = (index: number) => {
        setImages(prevImages => prevImages.filter((_, i) => i !== index));
    };

    const onSpaceClick = (spaceId: number) => {
        setBoxId(spaceId);
    };

    const clearParentSpace = () => {
        setBoxId(undefined);
    };

    return (
        <>
            <FormTitle title={t('create_space')} />
            <InputLabel>{t('name')}</InputLabel>
            <TextField
                id="outlined-basic"
                variant="outlined"
                value={name}
                onChange={handleNameChange}
                autoComplete="off"
            />
            {boxes?.data && <BoxSelector onClear={clearParentSpace} boxId={boxId} boxes={boxes.data} onSpaceClick={onSpaceClick} />}

            <ImageUploadButton fileInputRef={fileInputRef} onChange={handleImageChange} />
            {images.map((image, index) => (
                <ImagePreview
                    key={image.url}
                    imageUrl={image.url}
                    index={index}
                    onRemove={handleRemoveImage}
                />
            ))}


            {/* {errorMessage && <Alert severity="error" className={styles.errorMessage}>{errorMessage}</Alert>} */}
            <SaveButton onClick={saveSpace} disabled={!name} loading={isPending}/>
        </>
    );
};

export default CreateSpace;