import { TextField } from "@mui/material";

const InputComponent = (props) =>{
    return(
        <TextField label={props.label} variant={props.variant} type={props.type} onChange={props.onChange} value={props.value} fullWidth={props.fullWidth}>
        </TextField>
    );
}
export default InputComponent;