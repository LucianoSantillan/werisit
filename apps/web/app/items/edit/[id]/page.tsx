'use client';
import { InputLabel, TextField } from "@fordevreason/ui";
import CircularProgress from "@fordevreason/ui/components/feedback/CircularProgress";

import styles from "@/apps/web/app/items/edit/[id]/styles.module.css";
import { useEditItem } from "@/app/items/edit/[id]/viewModel";
import SaveButton from "@fordevreason/ui/components/ui/Buttons/SaveButton/SaveButton";


const EditItem: React.FC = () => {
    const {
        t,
        name,
        isLoading,
        isLoadingEdition,
        handleNameChange,
        handleBlur,
        handleSave,
        showError    } = useEditItem();


    return (
<>
            {isLoading ? (
                <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", flex: 1 }}>
                    <CircularProgress />
                </div>
            ) : (
                <div className={styles.contentContainer}>
                    <InputLabel>{t("title")}</InputLabel>
                    <TextField
                        id="outlined-basic"
                        sx={{ width: "400px", maxWidth: "100%" }}
                        variant="outlined"
                        placeholder="Name"
                        value={name}
                        onChange={handleNameChange}
                        onBlur={handleBlur}
                        error={showError}
                        helperText={showError ? "Name is required" : ""}
                    />
                    <br />
                    <SaveButton onClick={handleSave} loading={isLoadingEdition} disabled={!name} />
                </div>
            )}
        </>
    );
    
};

export default EditItem;