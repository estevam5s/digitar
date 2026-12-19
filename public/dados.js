// Listas de palavras frequentes, provérbios de domínio público e trechos de código originais.
export const PALAVRAS = {
  pt: `de a o que e do da em um para com não uma os no se na por mais as dos como mas ao ele das à seu sua ou quando muito nos já eu também só pelo pela até isso ela entre depois sem mesmo aos seus quem nas me esse eles você essa num nem suas meu às minha numa pelos elas qual nós lhe deles essas esses pelas este dele tu te vocês vos lhes meus minhas teu tua teus tuas nosso nossa nossos nossas dela delas esta estes estas aquele aquela aqueles aquelas isto aquilo estou está estamos estão estive esteve estivemos estiveram estava estávamos estavam ser sou somos são era éramos eram fui foi fomos foram ter tenho tem temos têm tinha tínhamos tinham tive teve tivemos tiveram fazer faz fazem feito fiz fez dizer diz disse dizem ir vai vamos vão ia vir vem veio ver vejo viu dar dá deu saber sei sabe sabia poder pode podem pôde querer quero quer queria ficar fica ficou passar passa passou dever deve devem tempo ano anos vez vezes dia dias coisa coisas casa vida mundo trabalho parte forma lugar caso ponto pessoa pessoas homem mulher filho filha pai mãe amigo amiga grupo país cidade estado governo empresa problema questão momento hora horas semana mês história água terra noite manhã tarde nome cabeça mão mãos olhos corpo palavra palavras exemplo lado fim começo grande pequeno novo velho bom boa melhor pior maior menor primeiro último próprio outro outra outros outras mesma certo certa possível importante difícil fácil alto baixo longo curto rápido devagar sempre nunca agora hoje ontem amanhã aqui ali lá cedo perto longe antes durante enquanto porque então assim ainda bem mal tanto pouco nada tudo algo alguém ninguém cada todo toda todos todas qualquer algum alguma vários muitas muitos pouca poucos sobre contra desde sob perante após mesa cadeira janela porta livro caneta papel escola aula aluno professor estudo prova nota código sistema dados rede tela teclado mouse arquivo pasta projeto tarefa reunião equipe cliente produto serviço preço valor conta dinheiro banco cartão compra venda loja mercado rua carro ônibus viagem caminho estrada praia mar rio campo árvore flor sol lua chuva vento frio calor música filme jogo time festa comida café pão leite fruta carne arroz feijão doce sal açúcar cor azul verde vermelho branco preto amarelo claro escuro feliz triste calmo forte fraco livre junto sozinho pronto cheio vazio aberto fechado simples comum real geral especial pessoal social público privado nacional local final total parecer começar terminar chegar sair entrar voltar levar trazer pegar deixar abrir fechar ler escrever falar ouvir pensar achar sentir viver morrer correr andar parar seguir mudar ganhar perder pagar comprar vender usar tentar precisar gostar ajudar mostrar lembrar esquecer aprender ensinar entender conhecer encontrar procurar esperar acreditar receber enviar chamar criar ganho`.split(/\s+/),
  en: `the be of and a to in he have it that for they with as not on she at by this we you do but from or which one would all will there say who make when can more if no man out other so what time up go about than into could state only new year some take come these know see use get like then first any work now may such give over think most even find day also after way many must look before great back through long where much should well people down own just because good each those feel seem how high too place little world very still nation hand old life tell write become here show house both between need mean call develop under last right move thing general school never same another begin while number part turn real leave might want point form off child few small since against ask late home interest large person end open public follow during present without again hold govern around possible head consider word program problem however lead system set order eye plan run keep face fact group play stand increase early course change help line city put close case force meet once water upon war build hear light unite live every country bring center let side try provide continue name certain power pay result question study woman member until far night always service away report something company week church toward start social room figure nature though young less enough almost read include president nothing yet better big boy cost business value second why clear expect family complete act sense mind experience art next near direct car law industry important girl god several matter usual rather per often kind among white reason action return foot care simple within love human along appear doctor believe speak active student month drive concern best door hope example inform body ever least probable understand reach effect different idea whole control condition field pass fall note special talk particular today measure walk teach low hour type carry rate remain full street easy although record sit determine level local sure receive thus moment spirit train college religion perhaps music grow free cause serve age book board recent sound office cut step class true history position above strong friend necessary add court deal tax support party whether either land material happen education death agree arm mother across quite anything town past view society manage answer break organize half fire lose money stop actual already effort wait department able political learn voice air together shall cover common subject draw short wife treat limit road letter color behind produce send term total university rise century success minute remember purpose test fight watch situation south ago difference stage father table rest bear entire market prepare explain offer plant charge ground west picture hard front lie modern dark surface rule regard dance peace observe future wall farm claim firm operation further pressure property morning amount top outside piece sometimes beauty trade fear demand wonder list accept judge paint mile soon responsible`.split(/\s+/),
};

export const CITACOES = {
  pt: [
    "Água mole em pedra dura, tanto bate até que fura.",
    "Quem não tem cão caça com gato.",
    "Devagar se vai ao longe.",
    "De grão em grão, a galinha enche o papo.",
    "Mais vale um pássaro na mão do que dois voando.",
    "A pressa é inimiga da perfeição.",
    "Quem semeia vento colhe tempestade.",
    "Em terra de cego, quem tem um olho é rei.",
    "Cão que ladra não morde.",
    "Quem com ferro fere, com ferro será ferido.",
    "Não deixe para amanhã o que você pode fazer hoje.",
    "A união faz a força.",
    "Antes tarde do que nunca.",
    "Quem espera sempre alcança.",
    "O hábito não faz o monge, mas a prática faz o mestre.",
    "Cada macaco no seu galho e cada tecla no seu dedo.",
    "Uma andorinha só não faz verão, mas mil teclas por minuto fazem um bom digitador.",
    "Quem conta um conto aumenta um ponto, e quem digita um texto revisa duas vezes.",
    "Errar é humano, persistir no erro é teimosia; corrigir com calma é treino.",
    "Roupa suja se lava em casa, e código sujo se refatora antes do commit.",
    "Nem tudo que reluz é ouro, nem todo teste verde significa que o sistema funciona.",
  ],
  en: [
    "Slow and steady wins the race.",
    "Practice makes perfect, but only deliberate practice makes progress.",
    "A journey of a thousand miles begins with a single step.",
    "Actions speak louder than words.",
    "The early bird catches the worm.",
    "Where there is a will, there is a way.",
    "Do not count your chickens before they hatch.",
    "When in Rome, do as the Romans do.",
    "Rome was not built in a day, and neither is a fast typist.",
    "An apple a day keeps the doctor away.",
    "Better late than never, but never late is better.",
    "Every keystroke you get right today saves a correction tomorrow.",
  ],
};

export const CODIGO = [
  `def media(valores):\n    if not valores:\n        return 0.0\n    return sum(valores) / len(valores)`,
  `for i, nome in enumerate(nomes, start=1):\n    print(f"{i}: {nome.title()}")`,
  `with open("dados.csv", encoding="utf-8") as arquivo:\n    linhas = [linha.strip().split(",") for linha in arquivo]`,
  `class Conta:\n    def __init__(self, titular, saldo=0):\n        self.titular = titular\n        self.saldo = saldo\n\n    def depositar(self, valor):\n        self.saldo += valor`,
  `pares = {n: n ** 2 for n in range(10) if n % 2 == 0}`,
  `try:\n    idade = int(input("Idade: "))\nexcept ValueError:\n    print("Digite apenas números")`,
  `import asyncio\n\nasync def principal():\n    await asyncio.sleep(1)\n    return "pronto"\n\nprint(asyncio.run(principal()))`,
  `def fibonacci(n):\n    a, b = 0, 1\n    for _ in range(n):\n        yield a\n        a, b = b, a + b`,
  `from dataclasses import dataclass\n\n@dataclass\nclass Ponto:\n    x: float\n    y: float = 0.0`,
  `nomes_ordenados = sorted(alunos, key=lambda a: (a["nota"], a["nome"]), reverse=True)`,
  `if __name__ == "__main__":\n    resultado = calcular(10, 20)\n    print(f"Resultado: {resultado:.2f}")`,
  `while tentativas < 3:\n    senha = input("Senha: ")\n    if valida(senha):\n        break\n    tentativas += 1`,
];

export const PONTUACAO = [",", ".", "?", "!", ":", ";", "-"];
