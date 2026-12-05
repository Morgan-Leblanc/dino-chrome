import { CHARACTERS, type CharacterId } from '../game/characters';
import classes from './CharacterPicker.module.css';

interface CharacterPickerProps {
  value: CharacterId | null;
  onChange: (id: CharacterId) => void;
}

/** Native radio buttons: arrow keys, focus and screen readers work out of the box. */
export const CharacterPicker = ({ value, onChange }: CharacterPickerProps) => (
  <fieldset className={classes.fieldset}>
    <legend className={classes.legend}>Choisis ton personnage</legend>
    <div className={classes.options}>
      {CHARACTERS.map((character) => (
        <label key={character.id} className={classes.option}>
          <input
            type="radio"
            name="character"
            value={character.id}
            checked={value === character.id}
            onChange={() => onChange(character.id)}
            className={classes.input}
          />
          <span className={classes.card}>
            <img src={character.sprite} alt="" className={classes.sprite} />
            <span className={classes.name}>{character.name}</span>
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);
