import { Button } from "@mui/material"

import styles from './DeleteSpace.module.css'

interface DeleteSpaceProps {
    onClose: () => void;
    onDelete: () => void;
}

export const DeleteSpace = ({ onClose, onDelete }: DeleteSpaceProps) => {
    return (
        <div>
            <div>Seguro desea eliminar este espacio?</div>
            <div className={styles.btnsContainer}>
                <Button onClick={onClose}>Cancelar</Button>
                <Button onClick={onDelete}>Eliminar</Button>
            </div>
        </div>
    )
}