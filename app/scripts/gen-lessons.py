"""Generates src/lessons/lessons.json and merges lesson copy into src/i18n/{en,pt}.json.

Single source for lesson structure + copy so the two locales can't drift. Run: python scripts/gen-lessons.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOL = 'So11111111111111111111111111111111111111112'
USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
JUP = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'
SKR = 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3'


def learn(en, pt, token=None, widget=None):
    return {'kind': 'learn', 'en': en, 'pt': pt, 'token': token, 'widget': widget}


def quiz(q, options, correct, explain):
    return {'kind': 'quiz', 'q': q, 'options': options, 'correct': correct, 'explain': explain}


def do(action, en, pt):
    return {'kind': 'do', 'action': action, 'en': en, 'pt': pt}


# What each option means, keyed by the English question: a right pick gets the why, a wrong pick gets the story of how it goes wrong.
FEEDBACK = {
    'Someone in a DM asks for your secret phrase to "verify" your wallet. What do you do?': [
        ('That is how most wallets get emptied: the "support agent" takes the phrase, moves everything out in seconds and disappears. No real support ever asks for it.',
         'É assim que a maioria das carteiras é esvaziada: o "suporte" pega a frase, tira tudo em segundos e some. Nenhum suporte de verdade pede isso.'),
        ('Exactly. Block, report, move on. Whoever has the phrase owns the wallet, so it never leaves you.',
         'Isso. Bloqueia, denuncia e segue a vida. Quem tem a frase é dono da carteira, então ela nunca sai de você.'),
        ('Half is still part of your key: it gives the scammer a head start, and they will be back asking for the rest. Zero words, always.',
         'Metade ainda é parte da sua chave: dá uma vantagem ao golpista, e ele volta pedindo o resto. Zero palavras, sempre.'),
    ],
    'BONK costs $0.00002. Does that make it cheap?': [
        ('A classic trap: "imagine if it reaches $1". With trillions of units, at $1 it would be worth more than all the money in the world. Price per unit says nothing.',
         'Armadilha clássica: "imagina se chega a US$ 1". Com trilhões de unidades, a US$ 1 ele valeria mais que todo o dinheiro do mundo. Preço por unidade não diz nada.'),
        ('Right. What matters is the total value (price × units), who holds it and whether you can sell. A $0.00002 token can be expensive and a $100 one cheap.',
         'Isso. Importa o valor total (preço × unidades), quem tem e se dá para vender. Um token de US$ 0,00002 pode ser caro e um de US$ 100 pode ser barato.'),
        ('A million BONK is about $20. Holding "a lot of units" feels good, but you spend the same dollars: the count is just a big number.',
         'Um milhão de BONK dá uns US$ 20. Ter "muitas unidades" parece bom, mas você gasta os mesmos dólares: a quantidade é só um número grande.'),
    ],
    'Why keep some SOL even if you only hold USDC?': [
        ('Right. Every transaction pays a tiny fee in SOL, even moving USDC. With zero SOL your USDC is stuck until someone sends you a little.',
         'Isso. Toda transação paga uma taxa pequena em SOL, até para mover USDC. Com zero SOL seu USDC fica preso até alguém te mandar um pouco.'),
        ('No law involved. It is how the network works: fees are paid in SOL, so without it nothing moves.',
         'Não tem lei nisso. É como a rede funciona: a taxa é paga em SOL, então sem SOL nada se move.'),
        ('There is one: picture sending your USDC and the wallet saying "not enough SOL for the fee". It happens a lot to people who only bought stablecoins.',
         'Tem motivo sim: imagine ir mandar seu USDC e a carteira dizer "SOL insuficiente para a taxa". Acontece muito com quem só comprou stablecoin.'),
    ],
    '10 wallets hold 80% of a token and its pool has $3k. Which light?': [
        ('Green means fewer known traps. Here 10 wallets can dump 80% at once into a $3k pool: the price collapses and you are the one left holding it.',
         'Verde é poucas armadilhas conhecidas. Aqui 10 carteiras podem despejar 80% de uma vez numa pool de US$ 3 mil: o preço desaba e quem fica segurando é você.'),
        ('Yellow fits one warning sign. Here there are two serious ones together, concentration and almost no liquidity, and that combination is red.',
         'Amarelo serve para um sinal de alerta. Aqui são dois graves juntos, concentração e quase nenhuma liquidez, e essa combinação é vermelho.'),
        ('Right. With $3k in the pool, selling even $500 moves the price a lot, and the big holders can get out first.',
         'Isso. Com US$ 3 mil na pool, vender só US$ 500 já mexe muito no preço, e os grandes podem sair primeiro.'),
    ],
    'Your history shows 7xKp…9fQ2. Before sending, you…': [
        ('That is what the lookalike scam counts on: someone sends you a tiny amount from an address that starts and ends like your friend\'s, so it shows up in your history. Copy it and the money goes to them.',
         'É com isso que o golpe do endereço parecido conta: alguém te manda uma quantia mínima de um endereço que começa e termina igual ao do seu amigo, para aparecer no seu histórico. Copiou, o dinheiro vai para ele.'),
        ('Right. Ask the person for the address again in a channel you trust and check all of it. Salvio also warns when an address looks like one you have used.',
         'Isso. Peça o endereço de novo à pessoa num canal de confiança e confira inteiro. O Salvio também avisa quando um endereço parece com um que você já usou.'),
        ('Scammers generate addresses with the same first and last characters in minutes. Checking 4 characters is exactly what they expect.',
         'Golpistas geram em minutos endereços com os mesmos primeiros e últimos caracteres. Conferir 4 caracteres é exatamente o que eles esperam.'),
    ],
    'Quote: 1 SOL → 135 USDC with 3% slippage. The least you get is about…': [
        ('135 is the quote, not a promise. The price moves between your tap and the network confirming; slippage is how much worse you accept.',
         '135 é a cotação, não uma promessa. O preço anda entre o seu toque e a confirmação da rede; o slippage é o quanto pior você aceita.'),
        ('Right: 3% of 135 is about 4. If the price moves more than that, the swap is cancelled and you only lose the tiny fee.',
         'Isso: 3% de 135 dá uns 4. Se o preço andar mais que isso, a troca é cancelada e você só perde a taxinha.'),
        ('That would be about 26% slippage. With 3% the swap never gives you less than about 131: it is cancelled first.',
         'Isso seria uns 26% de slippage. Com 3% a troca nunca te dá menos que uns 131: ela é cancelada antes.'),
    ],
    'A stablecoin is "stable" because…': [
        ('No law fixes a crypto price. Several "stable" coins without real reserves have lost their dollar value overnight.',
         'Nenhuma lei fixa preço de cripto. Várias moedas "estáveis" sem reserva de verdade já perderam o valor de um dólar de um dia para o outro.'),
        ('Right. Each USDC can be redeemed for about $1 because Circle holds the reserves and publishes reports on them.',
         'Isso. Cada USDC pode ser trocado por uns US$ 1 porque a Circle guarda as reservas e publica relatórios sobre elas.'),
        ('Solana is only the road it travels on. Many tokens on Solana swing wildly; the reserve is what keeps USDC near $1.',
         'A Solana é só a estrada por onde ela anda. Muitos tokens na Solana oscilam muito; o que segura o USDC perto de US$ 1 é a reserva.'),
    ],
    'Two tokens are called SKR. Which one is real?': [
        ('A copy can have any price, especially with a tiny pool. Price proves nothing about who made it.',
         'Uma cópia pode ter qualquer preço, ainda mais com uma pool pequena. Preço não prova quem criou.'),
        ('Right. Anyone can name a token SKR; only the official address is the real one. Salvio\'s scanner shows the full address.',
         'Isso. Qualquer um pode chamar um token de SKR; só o endereço oficial é o verdadeiro. O scanner do Salvio mostra o endereço inteiro.'),
        ('Not the same at all: a fake usually cannot be sold, or its creator can freeze it or print more. You would hold a ticket to nowhere.',
         'Não é igual não: o falso normalmente não dá para vender, ou o criador pode congelar ou imprimir mais. Você ficaria com um bilhete para lugar nenhum.'),
    ],
}


LESSONS = [
    ('wallet', 10, True, False, ('Your wallet', 'Sua carteira'), [
        learn('A wallet is an app that holds your keys. The keys prove the coins are yours: nobody else, not even Salvio, can move them.',
              'Uma carteira é um app que guarda suas chaves. As chaves provam que as moedas são suas: ninguém mais, nem o Salvio, consegue movê-las.'),
        learn('Your address is public, like an email: share it to receive. Your secret phrase is private, like a password that can never be reset.',
              'Seu endereço é público, como um e-mail: compartilhe para receber. Sua frase secreta é privada, como uma senha que nunca pode ser trocada.'),
        quiz(('Someone in a DM asks for your secret phrase to "verify" your wallet. What do you do?',
              'Alguém no privado pede sua frase secreta para "verificar" sua carteira. O que você faz?'),
             [('Send it, they are support', 'Mando, é o suporte'),
              ('Never share it: it is a scam', 'Nunca passo: é golpe'),
              ('Send only half of it', 'Mando só metade')], 1,
             ('No real support ever asks for it. Whoever has the phrase owns the wallet.',
              'Nenhum suporte de verdade pede isso. Quem tem a frase é dono da carteira.')),
        do('connect_wallet', 'Connect your wallet. We use Devnet, a practice network with play money.',
           'Conecte sua carteira. Usamos a Devnet, uma rede de treino com dinheiro de mentira.'),
    ]),
    ('prices', 10, True, False, ('Coins and prices', 'Moedas e preços'), [
        learn('Every token has a dollar price that changes all the time. This is SOL right now.',
              'Todo token tem um preço em dólar que muda o tempo todo. Este é o SOL agora.', SOL),
        learn('Beyond the famous coins there is a "long tail" of thousands of smaller tokens. BONK is one: its price has lots of zeros.',
              'Além das moedas famosas existe uma "cauda longa" de milhares de tokens menores. O BONK é um deles: o preço tem vários zeros.', BONK),
        learn('The 24h change shows how much it moved since yesterday. Smaller tokens can move 30% in a day, up or down.',
              'A variação de 24h mostra quanto mexeu desde ontem. Tokens menores podem variar 30% num dia, pra cima ou pra baixo.', JUP),
        learn('Time machine: what if you had put $100 in a year ago? Pick a coin and see where it ended, how low it went on the way, and what buying in parts would have done.',
              'Máquina do tempo: e se você tivesse colocado US$ 100 há um ano? Escolha uma moeda e veja onde terminou, o quanto caiu no caminho e o que comprar aos poucos teria feito.',
              widget='time_machine'),
        quiz(('BONK costs $0.00002. Does that make it cheap?', 'O BONK custa US$ 0,00002. Isso quer dizer que está barato?'),
             [('Yes, so it will go up', 'Sim, então vai subir'),
              ('Price alone says nothing: value and risk matter', 'Só o preço não diz nada: importam valor e risco'),
              ('Yes, buy a million', 'Sim, compra um milhão')], 1,
             ('A low price only means there are many units. It is not a bargain by itself.',
              'Preço baixo só quer dizer que existem muitas unidades. Isso sozinho não é pechincha.')),
    ]),
    ('receive', 15, True, False, ('Receiving', 'Receber'), [
        learn('To receive, share your address or its QR code. Receiving SOL costs you nothing.',
              'Para receber, compartilhe seu endereço ou o QR code dele. Receber SOL não custa nada.'),
        learn('Every Solana transaction pays a tiny fee in SOL, less than a cent. That is why you always keep a little SOL, even to move other tokens.',
              'Toda transação na Solana paga uma taxa minúscula em SOL, menos de um centavo. Por isso você sempre deixa um pouco de SOL, até para mover outros tokens.'),
        learn('The first time you get a new token, Solana opens a token account for it with a deposit of about 0.002 SOL, called rent. It is a deposit, not a fee.',
              'Na primeira vez que você recebe um token novo, a Solana abre uma conta de token para ele com um depósito de uns 0,002 SOL, chamado rent. É depósito, não taxa.'),
        do('receive_faucet', "Get 0.05 practice SOL from Salvio's faucet. It's Devnet SOL, with no real value.",
           'Pegue 0,05 SOL de treino no faucet do Salvio. É SOL da Devnet, sem valor real.'),
        quiz(('Why keep some SOL even if you only hold USDC?', 'Por que deixar um pouco de SOL mesmo se você só tem USDC?'),
             [('To pay network fees', 'Para pagar as taxas da rede'),
              ('The law requires it', 'A lei exige'),
              ('No reason', 'Por nada')], 0,
             ('Without SOL you cannot pay the fee to move your USDC.', 'Sem SOL você não consegue pagar a taxa para mover seu USDC.')),
    ]),
    ('risk', 15, True, False, ('Is this token safe?', 'Esse token é seguro?'), [
        learn('Anyone can create a token in seconds. Many are made to trap buyers.',
              'Qualquer um cria um token em segundos. Muitos são feitos para prender quem compra.'),
        learn('Salvio checks tokens with CoinGecko data: can the creator mint more or freeze yours? Do a few wallets hold most of it? Is there money in the pool?',
              'O Salvio checa tokens com dados da CoinGecko: o criador pode criar mais ou congelar os seus? Poucas carteiras têm quase tudo? Tem dinheiro na pool?'),
        do('scan_token', 'Scan BONK and read what the risk light says.', 'Escaneie o BONK e leia o que o semáforo diz.'),
        quiz(('10 wallets hold 80% of a token and its pool has $3k. Which light?',
              '10 carteiras têm 80% de um token e a pool tem US$ 3 mil. Qual cor?'),
             [('Green', 'Verde'), ('Yellow', 'Amarelo'), ('Red', 'Vermelho')], 2,
             ('Concentrated and almost no liquidity: a few holders can dump it and you may not be able to sell.',
              'Concentrado e quase sem liquidez: poucos donos podem vender tudo e você talvez não consiga vender.')),
        learn("Green doesn't mean it will go up. It means fewer known traps.",
              'Verde não quer dizer que vai subir. Quer dizer menos armadilhas conhecidas.'),
        learn('Now practice with real tokens: "Trap or not?" shows tokens trending on Solana right now. Guess the light before Salvio reveals it.',
              'Agora pratique com tokens de verdade: o "Cilada ou não?" mostra tokens em alta na Solana agora. Chute a cor antes do Salvio revelar.',
              widget='quiz_link'),
    ]),
    ('send', 20, True, False, ('Sending', 'Enviar'), [
        learn('Sending is final: there is no bank to undo it. Always check the address before confirming.',
              'Enviar é definitivo: não tem banco para desfazer. Sempre confira o endereço antes de confirmar.'),
        learn('Address poisoning: scammers send you a tiny amount from an address that starts and ends like one you use, hoping you copy it from your history.',
              'Address poisoning: golpistas mandam um valor minúsculo de um endereço que começa e termina igual a um que você usa, esperando que você copie do histórico.'),
        quiz(('Your history shows 7xKp…9fQ2. Before sending, you…', 'Seu histórico mostra 7xKp…9fQ2. Antes de enviar, você…'),
             [('Copy it from the history', 'Copio do histórico'),
              ('Check the full address with the person', 'Confiro o endereço inteiro com a pessoa'),
              ('Check only the first 4 characters', 'Confiro só os 4 primeiros caracteres')], 1,
             ('Lookalikes match the start and the end. Only the full address is safe.',
              'Os falsos batem no começo e no fim. Só o endereço inteiro é seguro.')),
        do('send_sol', "Send 0.01 practice SOL. Scan a QR code or paste an address. By default it goes back to Salvio's faucet.",
           'Envie 0,01 SOL de treino. Leia um QR code ou cole um endereço. Por padrão ele volta para o faucet do Salvio.'),
    ]),
    ('swap', 20, True, False, ('Swapping', 'Trocar'), [
        learn('A swap trades one token for another through a liquidity pool. Salvio gets quotes from Jupiter, which searches many pools.',
              'Uma troca (swap) converte um token em outro por uma pool de liquidez. O Salvio pega cotações da Jupiter, que procura em várias pools.'),
        learn('Each exchange (DEX) has its own pools, so the same swap pays differently on each. This is 1 SOL → USDC right now. Jupiter is an aggregator: it compares them all and can split your swap to get more.',
              'Cada corretora descentralizada (DEX) tem suas próprias pools, então a mesma troca rende diferente em cada uma. Isto é 1 SOL → USDC agora. A Jupiter é um agregador: compara todas e pode dividir sua troca para render mais.',
              widget='dex_compare'),
        learn('Slippage is how much worse the final price can be than the quote. Salvio warns you above 1%.',
              'Slippage é o quanto o preço final pode ficar pior que a cotação. O Salvio avisa acima de 1%.'),
        quiz(('Quote: 1 SOL → 135 USDC with 3% slippage. The least you get is about…',
              'Cotação: 1 SOL → 135 USDC com slippage de 3%. O mínimo que você recebe é uns…'),
             [('135 USDC', '135 USDC'), ('131 USDC', '131 USDC'), ('100 USDC', '100 USDC')], 1,
             ('3% of 135 is about 4, so at worst you get about 131 USDC.', '3% de 135 dá uns 4, então no pior caso você recebe uns 131 USDC.')),
        do('swap_sim_memo', 'Devnet has no real markets, so we simulate 0.01 SOL → USDC at the real price and record it on-chain as a memo.',
           'A Devnet não tem mercado de verdade, então simulamos 0,01 SOL → USDC com o preço real e registramos on-chain como memo.'),
    ]),
    ('stablecoins', 20, True, False, ('Stablecoins', 'Stablecoins'), [
        learn('A stablecoin tries to always be worth $1. USDC is backed by cash and short-term US bonds held by Circle.',
              'Uma stablecoin tenta valer sempre US$ 1. O USDC é lastreado em dinheiro e títulos curtos dos EUA guardados pela Circle.', USDC),
        learn('People use them to save in dollars, send money abroad in seconds and pay with tiny fees.',
              'As pessoas usam para guardar em dólar, mandar dinheiro para fora em segundos e pagar com taxas mínimas.'),
        quiz(('A stablecoin is "stable" because…', 'Uma stablecoin é "estável" porque…'),
             [('The law fixes its price', 'A lei fixa o preço'),
              ('Each unit is backed by about $1 in reserves', 'Cada unidade tem uns US$ 1 de reserva'),
              ('It runs on Solana', 'Ela roda na Solana')], 1,
             ('The reserve is the promise. Prefer well-known ones like USDC: a "stable" name alone means nothing.',
              'A reserva é a promessa. Prefira as conhecidas, como o USDC: só o nome "stable" não garante nada.')),
        do('stable_sim_memo', "Simulate converting 0.01 SOL to USDC at today's price and save it on-chain.",
           'Simule converter 0,01 SOL em USDC no preço de hoje e salve on-chain.'),
    ]),
    ('skr', 10, False, True, ('SKR, the Seeker token', 'SKR, o token do Seeker'), [
        learn('SKR is the token of the Solana Mobile ecosystem, distributed to Seeker owners and builders.',
              'O SKR é o token do ecossistema Solana Mobile, distribuído para quem tem Seeker e para quem constrói apps.', SKR),
        learn('You can stake SKR by delegating it to a Guardian and earn rewards. Salvio only explains: staking happens in the Seeker wallet.',
              'Dá para fazer staking de SKR delegando para um Guardian e ganhar recompensas. O Salvio só explica: o staking é feito na carteira do Seeker.'),
        learn('Watch out for fakes: the real SKR address is SKRbvo…ZhW3. Tokens with the same name and another address exist.',
              'Cuidado com falsos: o endereço do SKR verdadeiro é SKRbvo…ZhW3. Existem tokens com o mesmo nome e outro endereço.'),
        quiz(('Two tokens are called SKR. Which one is real?', 'Dois tokens se chamam SKR. Qual é o verdadeiro?'),
             [('The one with the higher price', 'O de preço maior'),
              ('The one whose address matches the official one', 'O que tem o endereço oficial'),
              ('Either one', 'Tanto faz')], 1,
             ('Names can be copied. Addresses cannot.', 'Nomes podem ser copiados. Endereços não.')),
    ]),
]


def main():
    lessons, en, pt = [], {}, {}
    for lid, xp, required, featured, (t_en, t_pt), cards in LESSONS:
        base = f'lesson.{lid}'
        en[f'{base}.title'], pt[f'{base}.title'] = t_en, t_pt
        out_cards = []
        for i, c in enumerate(cards, 1):
            k = f'{base}.c{i}'
            if c['kind'] == 'learn':
                en[k], pt[k] = c['en'], c['pt']
                card = {'kind': 'learn', 'textKey': k}
                if c['token']:
                    card['tokenAddress'] = c['token']
                if c['widget']:
                    card['widget'] = c['widget']
            elif c['kind'] == 'quiz':
                en[f'{k}.q'], pt[f'{k}.q'] = c['q']
                en[f'{k}.explain'], pt[f'{k}.explain'] = c['explain']
                opt_keys = []
                for j, (o_en, o_pt) in enumerate(c['options']):
                    en[f'{k}.o{j}'], pt[f'{k}.o{j}'] = o_en, o_pt
                    opt_keys.append(f'{k}.o{j}')
                card = {'kind': 'quiz', 'questionKey': f'{k}.q', 'optionKeys': opt_keys, 'correctIndex': c['correct'], 'explainKey': f'{k}.explain'}
                fb = FEEDBACK[c['q'][0]]
                assert len(fb) == len(c['options']), c['q'][0]
                card['feedbackKeys'] = []
                for j, (f_en, f_pt) in enumerate(fb):
                    en[f'{k}.f{j}'], pt[f'{k}.f{j}'] = f_en, f_pt
                    card['feedbackKeys'].append(f'{k}.f{j}')
            else:
                en[k], pt[k] = c['en'], c['pt']
                card = {'kind': 'do', 'action': c['action'], 'promptKey': k}
            out_cards.append(card)
        lesson = {'id': lid, 'titleKey': f'{base}.title', 'xp': xp, 'required': required}
        if featured:
            lesson['seekerFeatured'] = True
        lesson['cards'] = out_cards
        lessons.append(lesson)

    (ROOT / 'src/lessons/lessons.json').write_text(json.dumps(lessons, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    for loc, d in (('en', en), ('pt', pt)):
        p = ROOT / f'src/i18n/{loc}.json'
        cur = {k: v for k, v in json.loads(p.read_text(encoding='utf-8')).items() if not k.startswith('lesson.')}
        cur.update(d)
        p.write_text(json.dumps(cur, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(lessons)} lessons, {len(en)} keys per locale')


if __name__ == '__main__':
    main()
