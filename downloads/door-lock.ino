int Xin = A0;
int Yin = A1;
int KEYin = 9;
int BUZZER = 10;

int segmentPin[7] = {2, 3, 4, 5, 6, 7, 8};

int digitPattern[10][7] = {
  {1,1,1,1,1,1,0}, // 0
  {0,1,1,0,0,0,0}, // 1
  {1,1,0,1,1,0,1}, // 2
  {1,1,1,1,0,0,1}, // 3
  {0,1,1,0,0,1,1}, // 4
  {1,0,1,1,0,1,1}, // 5
  {1,0,1,1,1,1,1}, // 6
  {1,1,1,0,0,0,0}, // 7
  {1,1,1,1,1,1,1}, // 8
  {1,1,1,1,0,1,1}  // 9
};

int password[4] = {7, 8, 9, 5};
int inputNumber[4];
int inputCount = 0;
int ready = 1;
int melody[4] = {262, 330, 392, 523};

void showDigit(int number) {
  for (int i = 0; i < 7; i++) {
    digitalWrite(segmentPin[i], digitPattern[number][i]);
  }
}

int readNumber() {
  int x = analogRead(Xin);
  int y = analogRead(Yin);
  int button = digitalRead(KEYin);
  int number = 0;

  if (button == LOW) {
    number = 5;
  } else if (y > 600) {
    if (x > 600) {
      number = 7;
    }
    else if (x < 400) {
      number = 9;
    }
    else {
      number = 8;
    }
  } else if (y < 400) {
    if (x > 600) {
      number = 1;
    }
    else if (x < 400) {
      number = 3;
    }
    else {
      number = 2;
    }
  } else {
    if (x > 600) {
      number = 4;
    }
    else if (x < 400) {
      number = 6;
    }
  }
  return number;
}

void checkPassword() {
  int sameCount = 0;
  for (int i = 0; i < 4; i++) {
    if (inputNumber[i] == password[i]) {
      sameCount++;
    }
  }

  if (sameCount == 4) {
    for (int i = 0; i < 4; i++) {
      tone(BUZZER, melody[i]);
      delay(200);
      noTone(BUZZER);
      delay(50);
    }
  } else {
    for (int i = 0; i < 5; i++) {
      tone(BUZZER, 880);
      delay(200);
      tone(BUZZER, 440);
      delay(200);
    }
    noTone(BUZZER);
  }
  inputCount = 0;
}

void setup() {
  pinMode(KEYin, INPUT_PULLUP);
  for (int i = 0; i < 7; i++) {
    pinMode(segmentPin[i], OUTPUT);
    digitalWrite(segmentPin[i], LOW);
  }
}

void loop() {
  int number = readNumber();

  if (number == 0) {
    delay(30);
    if (readNumber() == 0) {
      ready = 1;
    }
  } else if (ready == 1) {

    delay(100);
    number = readNumber();
    if (number != 0) {
      showDigit(number);
      inputNumber[inputCount] = number;
      inputCount++;
      ready = 0;

      if (inputCount == 4) {
        checkPassword();
      }
    }
  }
  delay(20);
}
